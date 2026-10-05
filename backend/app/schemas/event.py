"""
Event validation schemas.
"""

from marshmallow import Schema, fields, validate, validates, ValidationError
from datetime import datetime, date, time


class EventSchema(Schema):
    title = fields.String(required=True, validate=validate.Length(min=3, max=150))
    description = fields.String(required=True, validate=validate.Length(min=10))
    venue = fields.String(required=True, validate=validate.Length(min=3, max=255))
    date = fields.Date(required=True, format='%Y-%m-%d')
    start_time = fields.Time(required=True, format='%H:%M')
    end_time = fields.Time(required=True, format='%H:%M')
    capacity = fields.Integer(required=True, validate=validate.Range(min=1, max=1000))
    avg_consultation_time = fields.Integer(required=False, validate=validate.Range(min=1, max=120))
    event_type = fields.String(
        required=False,
        validate=validate.OneOf(['Health Camp', 'Vaccination', 'Awareness Program'])
    )
    status = fields.String(
        required=False,
        validate=validate.OneOf(['draft', 'open', 'closed', 'cancelled'])
    )

    @validates('end_time')
    def validate_times(self, value, **kwargs):
        data = kwargs.get('data', {})
        start = data.get('start_time')
        if start and value <= start:
            raise ValidationError('End time must be after start time')
