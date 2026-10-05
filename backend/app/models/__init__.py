"""
Models package init — imports all SQLAlchemy models so Flask-Migrate
and SQLAlchemy metadata can discover them.
"""

from .user import User
from .event import Event
from .booking import Booking
from .token import Token
from .health_record import HealthRecord

__all__ = ['User', 'Event', 'Booking', 'Token', 'HealthRecord']

