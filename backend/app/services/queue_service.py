"""
Queue Service — Live queue management for health camp events.

Implements the state machine for token progression:
    waiting → called → in_progress → done
                ↓
             skipped (can be re-called)

Staff operations:
  - call_next   : Call the next waiting token (advances queue)
  - mark_done   : Mark the currently in-progress token as completed
  - skip_token  : Skip a specific token (move to end / mark skipped)
  - reset_queue : Reset entire event queue (emergency use only)

Public read:
  - get_queue_status : Returns current queue state for any user
"""

from datetime import datetime, timezone

from ..extensions import db
from ..models.event import Event
from ..models.token import Token
from ..models.booking import Booking
from ..models.user import User
from ..utils.errors import api_error


class QueueService:

    # ------------------------------------------------------------------
    # Public read: queue status snapshot
    # ------------------------------------------------------------------

    @staticmethod
    def get_queue_status(event_id):
        """
        Return a live snapshot of the event queue.
        """
        # Fetch tokens with patient names, and also join Event to get it in 1 query
        from sqlalchemy.orm import joinedload
        results = (
            db.session.query(Token, User.full_name, Event)
            .join(Booking, Token.booking_id == Booking.id)
            .join(User, Booking.patient_id == User.id)
            .join(Event, Token.event_id == Event.id)
            .filter(Token.event_id == event_id)
            .order_by(Token.sequence_number)
            .all()
        )
        
        if not results:
            # Fallback if no tokens exist for the event
            event = db.session.get(Event, event_id)
            if not event:
                return None, api_error('NOT_FOUND', 'Event not found', http_status=404)
            return {
                'event': event.to_dict(),
                'queue': {
                    'tokens': [],
                    'counts': {'waiting': 0, 'called': 0, 'in_progress': 0, 'done': 0, 'skipped': 0, 'cancelled': 0, 'total': 0},
                    'currently_serving': None,
                    'next_waiting': None,
                    'eta_minutes': 0,
                }
            }, None

        event = results[0][2]
        
        enriched_tokens = []
        tokens = []
        for t, full_name, _ in results:
            tokens.append(t)
            enriched_tokens.append({
                **t.to_dict(),
                'patient_name': full_name or 'Unknown',
            })

        counts = {
            'waiting':     sum(1 for t in tokens if t.status == 'waiting'),
            'called':      sum(1 for t in tokens if t.status == 'called'),
            'in_progress': sum(1 for t in tokens if t.status == 'in_progress'),
            'done':        sum(1 for t in tokens if t.status == 'done'),
            'skipped':     sum(1 for t in tokens if t.status == 'skipped'),
            'cancelled':   sum(1 for t in tokens if t.status == 'cancelled'),
            'total':       len(tokens),
        }

        currently_serving = next(
            (t for t in enriched_tokens if t['status'] in ('called', 'in_progress')),
            None
        )

        next_waiting = next(
            (t for t in enriched_tokens if t['status'] == 'waiting'),
            None
        )

        eta_minutes = counts['waiting'] * event.avg_consultation_time

        return {
            'event': event.to_dict(),
            'queue': {
                'tokens': enriched_tokens,
                'counts': counts,
                'currently_serving': currently_serving,
                'next_waiting': next_waiting,
                'eta_minutes': eta_minutes,
            }
        }, None

    # ------------------------------------------------------------------
    # Patient-scoped: position in queue
    # ------------------------------------------------------------------

    @staticmethod
    def get_patient_queue_position(patient_id, event_id):
        """
        Return queue position and ETA for a specific patient's token.
        """
        event = db.session.get(Event, event_id)
        if not event:
            return None, api_error('NOT_FOUND', 'Event not found', http_status=404)

        # Find patient's token for this event
        token = (
            Token.query
            .join(Booking)
            .filter(
                Token.event_id == event_id,
                Booking.patient_id == patient_id,
                Token.status.in_(['waiting', 'called', 'in_progress'])
            )
            .first()
        )

        if not token:
            return None, api_error('NOT_FOUND', 'No active token found for this event', http_status=404)

        # Count tokens ahead: sequence_number < this token's AND status is waiting/called/in_progress
        tokens_ahead = (
            Token.query
            .filter(
                Token.event_id == event_id,
                Token.sequence_number < token.sequence_number,
                Token.status.in_(['waiting', 'called', 'in_progress'])
            )
            .count()
        )

        # Currently serving
        currently_serving = (
            Token.query
            .filter(
                Token.event_id == event_id,
                Token.status.in_(['called', 'in_progress'])
            )
            .first()
        )

        eta_minutes = tokens_ahead * event.avg_consultation_time

        return {
            'token': token.to_dict(),
            'position': tokens_ahead + 1,          # 1-indexed: position 1 = you're next
            'tokens_ahead': tokens_ahead,
            'eta_minutes': eta_minutes,
            'currently_serving': currently_serving.token_number if currently_serving else None,
            'event': {
                'id': event.id,
                'title': event.title,
                'venue': event.venue,
                'avg_consultation_time': event.avg_consultation_time,
            }
        }, None

    # ------------------------------------------------------------------
    # Staff: call next token
    # ------------------------------------------------------------------

    @staticmethod
    def call_next(event_id, staff_id):
        """
        Advance the queue by calling the next waiting token.

        Business rules:
          - If a token is currently 'called', auto-advance it to 'in_progress'.
          - The oldest waiting token (lowest sequence_number) is called next.
          - Only one token can be 'called' or 'in_progress' at a time.
        """
        event = db.session.get(Event, event_id)
        if not event:
            return None, api_error('NOT_FOUND', 'Event not found', http_status=404)

        if event.status not in ('open', 'closed'):
            return None, api_error(
                'QUEUE_ERROR',
                'Cannot manage queue for an event in this state',
                http_status=400
            )

        try:
            # Check if anything is currently active
            active = (
                Token.query
                .filter(
                    Token.event_id == event_id,
                    Token.status.in_(['called', 'in_progress'])
                )
                .first()
            )

            if active and active.status == 'called':
                # Auto-advance the previously called token to in_progress
                active.status = 'in_progress'

            elif active and active.status == 'in_progress':
                return None, api_error(
                    'TOKEN_IN_PROGRESS',
                    f'Token {active.token_number} is currently in progress. Mark it done first.',
                    http_status=409
                )

            # Fetch the next waiting token (lowest sequence that is still waiting)
            from sqlalchemy.orm import joinedload
            next_token = (
                Token.query
                .options(joinedload(Token.booking))
                .filter(
                    Token.event_id == event_id,
                    Token.status == 'waiting'
                )
                .order_by(Token.sequence_number)
                .first()
            )

            if not next_token:
                # No more waiting — check if skipped tokens exist
                skipped = (
                    Token.query
                    .filter(Token.event_id == event_id, Token.status == 'skipped')
                    .order_by(Token.sequence_number)
                    .count()
                )
                msg = 'No more waiting tokens in queue.'
                if skipped:
                    msg += f' There are {skipped} skipped token(s).'
                return None, api_error('QUEUE_EMPTY', msg, http_status=404)

            # Call the next token
            next_token.status = 'called'
            next_token.called_at = datetime.now(timezone.utc)

            # Trigger notification to patient in same transaction
            if next_token.booking and next_token.booking.patient_id:
                from .notification_service import NotificationService
                NotificationService.add(
                    user_id=next_token.booking.patient_id,
                    title=f"Token Called — {event.title}",
                    message=f"Token #{next_token.token_number} is now active! Please report to the consultation desk.",
                    notification_type='queue_called',
                    session_only=True
                )

            db.session.commit()

            # Return full queue snapshot so the caller gets updated state
            snapshot, err = QueueService.get_queue_status(event_id)
            return snapshot, err

        except Exception as e:
            db.session.rollback()
            return None, api_error('INTERNAL_ERROR', f'Queue operation failed: {str(e)}', http_status=500)

    # ------------------------------------------------------------------
    # Staff: mark current token as done
    # ------------------------------------------------------------------

    @staticmethod
    def mark_done(event_id, token_id):
        """Mark the active (called/in_progress) token as done."""
        token = db.session.get(Token, token_id)

        if not token or token.event_id != event_id:
            return None, api_error('NOT_FOUND', 'Token not found for this event', http_status=404)

        if token.status not in ('called', 'in_progress'):
            return None, api_error(
                'INVALID_STATE',
                f'Token {token.token_number} is not active (current status: {token.status})',
                http_status=400
            )

        try:
            token.status = 'done'
            token.completed_at = datetime.now(timezone.utc)

            # Update booking status to completed
            booking = db.session.get(Booking, token.booking_id)
            if booking:
                booking.status = 'completed'

            db.session.commit()

            snapshot, err = QueueService.get_queue_status(event_id)
            return snapshot, err

        except Exception as e:
            db.session.rollback()
            return None, api_error('INTERNAL_ERROR', f'Failed to mark token done: {str(e)}', http_status=500)

    # ------------------------------------------------------------------
    # Staff: skip a specific token
    # ------------------------------------------------------------------

    @staticmethod
    def skip_token(event_id, token_id):
        """
        Skip a specific token.
        Skipped tokens move to the end of the queue logically
        (status = 'skipped', can be manually re-called via re-queue).
        """
        token = db.session.get(Token, token_id)

        if not token or token.event_id != event_id:
            return None, api_error('NOT_FOUND', 'Token not found for this event', http_status=404)

        if token.status not in ('waiting', 'called'):
            return None, api_error(
                'INVALID_STATE',
                f'Token {token.token_number} cannot be skipped (status: {token.status})',
                http_status=400
            )

        try:
            token.status = 'skipped'
            db.session.commit()

            snapshot, err = QueueService.get_queue_status(event_id)
            return snapshot, err

        except Exception as e:
            db.session.rollback()
            return None, api_error('INTERNAL_ERROR', f'Failed to skip token: {str(e)}', http_status=500)

    # ------------------------------------------------------------------
    # Staff: re-queue a skipped token
    # ------------------------------------------------------------------

    @staticmethod
    def requeue_token(event_id, token_id):
        """Re-queue a previously skipped token by resetting it to 'waiting'."""
        token = db.session.get(Token, token_id)

        if not token or token.event_id != event_id:
            return None, api_error('NOT_FOUND', 'Token not found for this event', http_status=404)

        if token.status != 'skipped':
            return None, api_error(
                'INVALID_STATE',
                f'Only skipped tokens can be re-queued (status: {token.status})',
                http_status=400
            )

        try:
            token.status = 'waiting'
            token.called_at = None
            db.session.commit()

            snapshot, err = QueueService.get_queue_status(event_id)
            return snapshot, err

        except Exception as e:
            db.session.rollback()
            return None, api_error('INTERNAL_ERROR', f'Failed to re-queue token: {str(e)}', http_status=500)

    # ------------------------------------------------------------------
    # Staff/Admin: reset entire event queue
    # ------------------------------------------------------------------

    @staticmethod
    def reset_queue(event_id):
        """
        Reset ALL tokens in an event queue back to 'waiting'.
        Emergency-use only. This is irreversible without database backup.
        """
        event = db.session.get(Event, event_id)
        if not event:
            return None, api_error('NOT_FOUND', 'Event not found', http_status=404)

        try:
            updated = (
                Token.query
                .filter(Token.event_id == event_id)
                .filter(Token.status.in_(['called', 'in_progress', 'skipped', 'done']))
                .all()
            )

            reset_count = len(updated)
            for t in updated:
                if t.status != 'cancelled':  # never touch cancelled tokens
                    t.status = 'waiting'
                    t.called_at = None
                    t.completed_at = None

            # Also reset completed bookings for these tokens
            booking_ids = [t.booking_id for t in updated]
            Booking.query.filter(
                Booking.id.in_(booking_ids),
                Booking.status == 'completed'
            ).update({'status': 'confirmed'}, synchronize_session='fetch')

            db.session.commit()

            return {
                'message': f'Queue reset. {reset_count} token(s) set back to waiting.',
                'reset_count': reset_count,
                'event_id': event_id,
            }, None

        except Exception as e:
            db.session.rollback()
            return None, api_error('INTERNAL_ERROR', f'Failed to reset queue: {str(e)}', http_status=500)
