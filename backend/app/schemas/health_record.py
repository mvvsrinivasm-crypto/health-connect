"""
Health Record validation schema using Marshmallow.
"""

from marshmallow import Schema, fields, validate, validates, ValidationError


class CreateHealthRecordSchema(Schema):
    token_id = fields.Integer(required=True, error_messages={'required': 'token_id is required'})
    blood_pressure_systolic = fields.Integer(
        required=False, allow_none=True,
        validate=validate.Range(min=50, max=260, error='Systolic BP must be between 50 and 260')
    )
    blood_pressure_diastolic = fields.Integer(
        required=False, allow_none=True,
        validate=validate.Range(min=30, max=160, error='Diastolic BP must be between 30 and 160')
    )
    heart_rate = fields.Integer(
        required=False, allow_none=True,
        validate=validate.Range(min=30, max=220, error='Heart rate must be between 30 and 220')
    )
    temperature = fields.Float(
        required=False, allow_none=True,
        validate=validate.Range(min=90.0, max=110.0, error='Temperature must be between 90.0 and 110.0 °F')
    )
    weight_kg = fields.Float(
        required=False, allow_none=True,
        validate=validate.Range(min=1.0, max=300.0, error='Weight must be between 1 and 300 kg')
    )
    height_cm = fields.Float(
        required=False, allow_none=True,
        validate=validate.Range(min=30.0, max=250.0, error='Height must be between 30 and 250 cm')
    )
    blood_sugar = fields.Float(
        required=False, allow_none=True,
        validate=validate.Range(min=20.0, max=600.0, error='Blood sugar must be between 20 and 600 mg/dL')
    )
    spo2 = fields.Float(
        required=False, allow_none=True,
        validate=validate.Range(min=50.0, max=100.0, error='SpO2 must be between 50 and 100%')
    )
    notes = fields.String(required=False, allow_none=True, validate=validate.Length(max=2000))
