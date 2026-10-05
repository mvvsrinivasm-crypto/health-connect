"""
Health Record model — Vitals and clinical notes recorded during checkup.
"""

from datetime import datetime
from ..extensions import db


class HealthRecord(db.Model):
    __tablename__ = 'health_records'

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    event_id = db.Column(db.Integer, db.ForeignKey('events.id', ondelete='CASCADE'), nullable=False, index=True)
    token_id = db.Column(db.Integer, db.ForeignKey('tokens.id', ondelete='CASCADE'), nullable=False, unique=True, index=True)
    recorded_by_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)

    blood_pressure_systolic = db.Column(db.Integer, nullable=True)
    blood_pressure_diastolic = db.Column(db.Integer, nullable=True)
    heart_rate = db.Column(db.Integer, nullable=True)
    temperature = db.Column(db.Float, nullable=True)
    weight_kg = db.Column(db.Float, nullable=True)
    height_cm = db.Column(db.Float, nullable=True)
    bmi = db.Column(db.Float, nullable=True)
    blood_sugar = db.Column(db.Float, nullable=True)
    spo2 = db.Column(db.Float, nullable=True)
    notes = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    patient = db.relationship('User', foreign_keys=[patient_id])
    recorded_by = db.relationship('User', foreign_keys=[recorded_by_id])
    event = db.relationship('Event')
    token = db.relationship('Token')

    def calculate_bmi(self):
        """Calculate BMI if weight and height are present."""
        if self.weight_kg and self.height_cm and self.height_cm > 0:
            height_m = self.height_cm / 100.0
            self.bmi = round(self.weight_kg / (height_m * height_m), 2)
        else:
            self.bmi = None
        return self.bmi

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.full_name if self.patient else None,
            'patient_email': self.patient.email if self.patient else None,
            'event_id': self.event_id,
            'event_title': self.event.title if self.event else None,
            'token_id': self.token_id,
            'token_number': self.token.token_number if self.token else None,
            'recorded_by_id': self.recorded_by_id,
            'recorded_by_name': self.recorded_by.full_name if self.recorded_by else None,
            'blood_pressure_systolic': self.blood_pressure_systolic,
            'blood_pressure_diastolic': self.blood_pressure_diastolic,
            'blood_pressure': f"{self.blood_pressure_systolic}/{self.blood_pressure_diastolic}" if self.blood_pressure_systolic and self.blood_pressure_diastolic else None,
            'heart_rate': self.heart_rate,
            'temperature': self.temperature,
            'weight_kg': self.weight_kg,
            'height_cm': self.height_cm,
            'bmi': self.bmi,
            'blood_sugar': self.blood_sugar,
            'spo2': self.spo2,
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f'<HealthRecord id={self.id} patient_id={self.patient_id} token_id={self.token_id}>'
