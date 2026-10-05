"""
Event model — Health Camps, Vaccination Drives, Awareness Programs.
"""

from datetime import datetime
from ..extensions import db


class Event(db.Model):
    __tablename__ = 'events'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=False)
    venue = db.Column(db.String(255), nullable=False)
    date = db.Column(db.Date, nullable=False, index=True)
    start_time = db.Column(db.Time, nullable=False)
    end_time = db.Column(db.Time, nullable=False)
    capacity = db.Column(db.Integer, nullable=False, default=50)
    avg_consultation_time = db.Column(db.Integer, nullable=False, default=10)  # minutes per patient
    event_type = db.Column(db.String(50), nullable=False, default='Health Camp')  # Health Camp, Vaccination, Awareness Program
    status = db.Column(db.String(20), nullable=False, default='draft', index=True)  # draft, open, closed, cancelled
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    bookings = db.relationship('Booking', back_populates='event', lazy='dynamic', cascade='all, delete-orphan')
    tokens = db.relationship('Token', back_populates='event', lazy='dynamic', cascade='all, delete-orphan')

    @property
    def booked_count(self):
        """Count of active (non-cancelled) bookings."""
        from .booking import Booking
        return Booking.query.filter_by(event_id=self.id).filter(Booking.status != 'cancelled').count()

    @property
    def spots_remaining(self):
        """Available capacity spots."""
        return max(0, self.capacity - self.booked_count)

    def to_dict(self, booked_count=None):
        count = booked_count if booked_count is not None else self.booked_count
        spots = max(0, self.capacity - count)
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'venue': self.venue,
            'date': self.date.strftime('%Y-%m-%d') if self.date else None,
            'start_time': self.start_time.strftime('%H:%M') if self.start_time else None,
            'end_time': self.end_time.strftime('%H:%M') if self.end_time else None,
            'capacity': self.capacity,
            'booked_count': count,
            'spots_remaining': spots,
            'avg_consultation_time': self.avg_consultation_time,
            'event_type': self.event_type,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f'<Event {self.title} ({self.status})>'
