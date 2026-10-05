"""
Booking & Token service.

Implements atomic event booking and token generation using database transactions
and row-level locking to prevent race conditions or token collisions under concurrency.
"""

from ..extensions import db
from ..models.event import Event
from ..models.booking import Booking
from ..models.token import Token
from ..utils.errors import api_error


class BookingService:
    @staticmethod
    def book_event(patient_id, event_id):
        """
        Book a spot in a health camp event and generate a digital token in one transaction.

        Args:
            patient_id (int): Patient user ID.
            event_id (int): Event ID to book.

        Returns:
            Tuple of (booking_dict, error_response).
        """
        try:
            # 1. Fetch event with row-level lock where supported to prevent capacity races
            event = db.session.query(Event).filter_by(id=event_id).with_for_update().first()

            if not event:
                return None, api_error('NOT_FOUND', 'Health camp event not found', http_status=404)

            # 2. Check if event is open for booking
            if event.status != 'open':
                return None, api_error('EVENT_CLOSED', f'This camp is currently {event.status} for bookings', http_status=400)

            # 3. Check capacity limits
            if event.spots_remaining <= 0:
                return None, api_error('CAPACITY_EXCEEDED', 'This health camp is fully booked', http_status=409)

            # 4. Check for active existing booking by patient for this event
            existing = Booking.query.filter_by(
                patient_id=patient_id,
                event_id=event_id
            ).filter(Booking.status != 'cancelled').first()

            if existing:
                return None, api_error('DUPLICATE_BOOKING', 'You already have an active booking for this health camp', http_status=409)

            # 5. Create Booking record
            booking = Booking(
                patient_id=patient_id,
                event_id=event_id,
                status='confirmed'
            )
            db.session.add(booking)
            db.session.flush()  # Obtain booking.id within transaction

            # 6. Calculate sequence number (max existing sequence for event + 1)
            last_token = Token.query.filter_by(event_id=event_id).order_by(Token.sequence_number.desc()).first()
            next_seq = (last_token.sequence_number + 1) if last_token else 1

            token_num = f"HC-{event_id:02d}-{next_seq:03d}"

            # 7. Create Token record
            token = Token(
                token_number=token_num,
                sequence_number=next_seq,
                booking_id=booking.id,
                event_id=event_id,
                status='waiting'
            )
            db.session.add(token)

            # 8. Trigger notification for patient in same transaction
            from .notification_service import NotificationService
            NotificationService.add(
                user_id=patient_id,
                title=f"Booking Confirmed — {event.title}",
                message=f"Your spot at {event.title} is confirmed. Your token number is {token_num}.",
                notification_type='booking_confirmed',
                session_only=True
            )

            # 9. Commit atomic transaction
            db.session.commit()
            from ..utils.cache import events_cache
            events_cache.clear()

            return booking.to_dict(), None

        except Exception as e:
            db.session.rollback()
            return None, api_error('INTERNAL_ERROR', f'Failed to process booking: {str(e)}', http_status=500)

    @staticmethod
    def get_patient_active_token(patient_id):
        """Get current active booking & digital token for a patient, plus history."""
        from sqlalchemy.orm import joinedload, aliased
        from sqlalchemy import func, select

        BookingAlias = aliased(Booking)
        # Subquery for booked_counts
        subq = (
            select(func.count(BookingAlias.id))
            .where(BookingAlias.event_id == Booking.event_id, BookingAlias.status != 'cancelled')
            .scalar_subquery()
        )

        bookings_with_counts = (
            db.session.query(Booking, subq.label('event_booked_count'))
            .options(
                joinedload(Booking.event),
                joinedload(Booking.token)
            )
            .filter(Booking.patient_id == patient_id)
            .order_by(Booking.booking_time.desc())
            .all()
        )

        active_booking = None
        for b, count in bookings_with_counts:
            if b.status != 'cancelled' and b.token and b.token.status in ['waiting', 'called', 'in_progress']:
                active_booking = b
                active_count = count
                break

        return (
            active_booking.to_dict(event_booked_count=active_count) if active_booking else None,
            [b.to_dict(event_booked_count=count) for b, count in bookings_with_counts],
            None
        )

    @staticmethod
    def cancel_booking(patient_id, booking_id):
        """Cancel patient's booking and token."""
        booking = db.session.get(Booking, booking_id)

        if not booking:
            return None, api_error('NOT_FOUND', 'Booking record not found', http_status=404)

        if booking.patient_id != patient_id:
            return None, api_error('FORBIDDEN', 'Cannot cancel another patient\'s booking', http_status=403)

        if booking.status == 'cancelled':
            return None, api_error('BAD_REQUEST', 'Booking is already cancelled', http_status=400)

        booking.status = 'cancelled'
        if booking.token:
            booking.token.status = 'cancelled'

        db.session.commit()
        from ..utils.cache import events_cache
        events_cache.clear()
        
        return booking.to_dict(), None
