"""
Booking model — Links patient to an event.
"""

from datetime import datetime
from ..extensions import db


class Booking(db.Model):
    __tablename__ = 'bookings'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id', ondelete='CASCADE'), nullable=False, index=True)
    booking_time = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='confirmed', index=True)  # confirmed, completed, cancelled

    # Relationships
    patient = db.relationship('User', backref=db.backref('bookings', lazy='dynamic', cascade='all, delete-orphan'))
    event = db.relationship('Event', back_populates='bookings')
    token = db.relationship('Token', back_populates='booking', uselist=False, cascade='all, delete-orphan')

    def to_dict(self, event_booked_count=None):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'event_id': self.event_id,
            'booking_time': self.booking_time.isoformat() if self.booking_time else None,
            'status': self.status,
            'event': self.event.to_dict(booked_count=event_booked_count) if self.event else None,
            'token': self.token.to_dict() if self.token else None,
        }

    def __repr__(self):
        return f'<Booking Patient:{self.patient_id} Event:{self.event_id} ({self.status})>'
