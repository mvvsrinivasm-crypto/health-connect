"""
Token model — Digital queue token generated upon booking.
"""

from datetime import datetime
from ..extensions import db


class Token(db.Model):
    __tablename__ = 'tokens'

    id = db.Column(db.Integer, primary_key=True)
    token_number = db.Column(db.String(50), nullable=False, index=True)  # e.g., HC-101
    sequence_number = db.Column(db.Integer, nullable=False)  # 1, 2, 3... per event
    booking_id = db.Column(db.Integer, db.ForeignKey('bookings.id', ondelete='CASCADE'), nullable=False, unique=True)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id', ondelete='CASCADE'), nullable=False, index=True)
    status = db.Column(db.String(20), nullable=False, default='waiting', index=True)  # waiting, called, in_progress, done, skipped, cancelled
    called_at = db.Column(db.DateTime, nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    booking = db.relationship('Booking', back_populates='token')
    event = db.relationship('Event', back_populates='tokens')

    def to_dict(self):
        return {
            'id': self.id,
            'token_number': self.token_number,
            'sequence_number': self.sequence_number,
            'booking_id': self.booking_id,
            'event_id': self.event_id,
            'status': self.status,
            'called_at': self.called_at.isoformat() if self.called_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f'<Token {self.token_number} ({self.status})>'
