"""
User validation schemas using Marshmallow.
"""

from marshmallow import Schema, fields, validate, validates, ValidationError
import re


class RegisterSchema(Schema):
    email = fields.Email(required=True, error_messages={'required': 'Email is required'})
    password = fields.String(
        required=True,
        validate=validate.Length(min=6, error='Password must be at least 6 characters long')
    )
    full_name = fields.String(
        required=True,
        validate=validate.Length(min=2, max=100, error='Full name must be between 2 and 100 characters')
    )
    phone = fields.String(required=False, allow_none=True)
    role = fields.String(
        required=False,
        validate=validate.OneOf(['patient', 'staff', 'doctor', 'admin'], error='Invalid role')
    )

    @validates('phone')
    def validate_phone(self, value, **kwargs):
        if value and not re.match(r'^\+?[0-9]{10,15}$', value):
            raise ValidationError('Invalid phone number format')


class LoginSchema(Schema):
    email = fields.Email(required=True, error_messages={'required': 'Email is required'})
    password = fields.String(required=True, error_messages={'required': 'Password is required'})
