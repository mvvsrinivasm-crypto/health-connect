"""
Event service — logic for health camps CRUD and status changes.
"""

from datetime import datetime
from ..extensions import db
from ..models.event import Event
from ..utils.errors import api_error


class EventService:
    @staticmethod
    def booked_counts(event_ids):
        if not event_ids:
            return {}
        from sqlalchemy import func
        from ..models.booking import Booking
        query = db.session.query(Booking.event_id, func.count(Booking.id)).filter(
            Booking.event_id.in_(event_ids),
            Booking.status != 'cancelled'
        ).group_by(Booking.event_id)
        return {row[0]: row[1] for row in query.all()}

    @staticmethod
    def get_events(status=None, event_type=None):
        """Fetch all events with optional status and event_type filtering."""
        from sqlalchemy import func, select
        from ..models.booking import Booking

        # Correlated subquery for booked counts
        subq = (
            select(func.count(Booking.id))
            .where(Booking.event_id == Event.id, Booking.status != 'cancelled')
            .scalar_subquery()
        )

        query = db.session.query(Event, subq.label('booked_count'))
        if status:
            query = query.filter(Event.status == status)
        if event_type:
            query = query.filter(Event.event_type == event_type)

        results = query.order_by(Event.date.asc(), Event.start_time.asc()).all()
        return [e.to_dict(booked_count=count) for e, count in results]

    @staticmethod
    def get_event_by_id(event_id):
        """Fetch event details by ID."""
        from sqlalchemy import func, select
        from ..models.booking import Booking

        subq = (
            select(func.count(Booking.id))
            .where(Booking.event_id == Event.id, Booking.status != 'cancelled')
            .scalar_subquery()
        )
        
        result = db.session.query(Event, subq.label('booked_count')).filter(Event.id == event_id).first()
        if not result:
            return None, api_error('NOT_FOUND', 'Health camp event not found', http_status=404)
        
        e, count = result
        return e.to_dict(booked_count=count), None

    @staticmethod
    def create_event(data):
        """Create a new health camp event (Admin only)."""
        event = Event(
            title=data['title'].strip(),
            description=data['description'].strip(),
            venue=data['venue'].strip(),
            date=data['date'],
            start_time=data['start_time'],
            end_time=data['end_time'],
            capacity=data['capacity'],
            avg_consultation_time=data.get('avg_consultation_time', 10),
            event_type=data.get('event_type', 'Health Camp'),
            status=data.get('status', 'draft')
        )
        db.session.add(event)
        db.session.commit()
        from ..utils.cache import events_cache
        events_cache.clear()
        return event.to_dict(), None

    @staticmethod
    def update_event(event_id, data):
        """Update existing event details (Admin only)."""
        event = db.session.get(Event, event_id)
        if not event:
            return None, api_error('NOT_FOUND', 'Health camp event not found', http_status=404)

        for key, val in data.items():
            if hasattr(event, key) and val is not None:
                setattr(event, key, val)

        db.session.commit()
        from ..utils.cache import events_cache
        events_cache.clear()
        return event.to_dict(), None

    @staticmethod
    def change_event_status(event_id, status):
        """Open, close, or cancel an event (Admin only)."""
        if status not in ['draft', 'open', 'closed', 'cancelled']:
            return None, api_error('VALIDATION_ERROR', 'Invalid status transition', http_status=422)

        event = db.session.get(Event, event_id)
        if not event:
            return None, api_error('NOT_FOUND', 'Health camp event not found', http_status=404)

        event.status = status
        db.session.commit()
        from ..utils.cache import events_cache
        events_cache.clear()
        return event.to_dict(), None
