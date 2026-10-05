"""
Health Record Service — Logic for health checkup record management.
"""

from datetime import datetime, timezone
from ..extensions import db
from ..models.health_record import HealthRecord
from ..models.token import Token
from ..models.booking import Booking
from ..models.user import User
from ..models.event import Event
from ..utils.errors import api_error


class HealthRecordService:

    @staticmethod
    def create_record(recorded_by_id, data):
        """
        Create a health checkup record for a completed token.

        Args:
            recorded_by_id (int): ID of staff/admin user recording the vitals
            data (dict): Validated input data containing token_id and vitals

        Returns:
            Tuple of (record_dict, None) on success, OR (None, api_error_response) on error
        """
        token_id = data.get('token_id')
        token = db.session.get(Token, token_id)
        if not token:
            return None, api_error('TOKEN_NOT_FOUND', f'Token with ID {token_id} does not exist', http_status=404)

        # Check token status - must be 'done'
        if token.status != 'done':
            return None, api_error(
                'INVALID_TOKEN_STATUS',
                f'Health records can only be created for completed tokens (current status: {token.status})',
                http_status=400
            )

        # Check if health record already exists for this token
        existing_record = HealthRecord.query.filter_by(token_id=token_id).first()
        if existing_record:
            return None, api_error(
                'RECORD_ALREADY_EXISTS',
                f'A health record already exists for token ID {token_id}',
                http_status=409
            )

        booking = token.booking
        if not booking:
            return None, api_error('BOOKING_NOT_FOUND', 'Associated booking for token not found', http_status=404)

        patient_id = booking.patient_id
        event_id = token.event_id

        # Auto-mark booking as completed if not already
        if booking.status != 'completed':
            booking.status = 'completed'

        record = HealthRecord(
            patient_id=patient_id,
            event_id=event_id,
            token_id=token_id,
            recorded_by_id=recorded_by_id,
            blood_pressure_systolic=data.get('blood_pressure_systolic'),
            blood_pressure_diastolic=data.get('blood_pressure_diastolic'),
            heart_rate=data.get('heart_rate'),
            temperature=data.get('temperature'),
            weight_kg=data.get('weight_kg'),
            height_cm=data.get('height_cm'),
            blood_sugar=data.get('blood_sugar'),
            spo2=data.get('spo2'),
            notes=data.get('notes'),
            created_at=datetime.now(timezone.utc)
        )

        record.calculate_bmi()

        db.session.add(record)
        # Trigger notification for patient in same transaction
        from .notification_service import NotificationService
        event_title = token.event.title if token and token.event else "Health Camp"
        NotificationService.add(
            user_id=patient_id,
            title="Health Checkup Record Available",
            message=f"Your vitals and clinical checkup summary from {event_title} are now available in your patient records.",
            notification_type='health_record_ready',
            session_only=True
        )

        db.session.commit()

        return record.to_dict(), None

    @staticmethod
    def get_records_for_patient(patient_id):
        """
        Get all health records for a given patient.
        """
        records = HealthRecord.query.filter_by(patient_id=patient_id).order_by(HealthRecord.created_at.desc()).all()
        return [r.to_dict() for r in records]

    @staticmethod
    def get_records_for_event(event_id):
        """
        Get all health records recorded for an event.
        """
        records = HealthRecord.query.filter_by(event_id=event_id).order_by(HealthRecord.created_at.desc()).all()
        return [r.to_dict() for r in records]

    @staticmethod
    def get_record_by_id(record_id, requesting_user):
        """
        Get a specific health record by ID, checking permissions.
        Patient can only access their own record. Staff/Admin can access any record.
        """
        record = db.session.get(HealthRecord, record_id)
        if not record:
            return None, api_error('RECORD_NOT_FOUND', f'Health record with ID {record_id} not found', http_status=404)

        if requesting_user.get('role') == 'patient' and record.patient_id != requesting_user.get('id'):
            return None, api_error('FORBIDDEN', 'You do not have permission to view this health record', http_status=403)

        return record.to_dict(), None

    @staticmethod
    def get_record_by_token_id(token_id, requesting_user):
        """
        Get health record associated with a specific token ID.
        """
        record = HealthRecord.query.filter_by(token_id=token_id).first()
        if not record:
            return None, api_error('RECORD_NOT_FOUND', f'Health record for token ID {token_id} not found', http_status=404)

        if requesting_user.get('role') == 'patient' and record.patient_id != requesting_user.get('id'):
            return None, api_error('FORBIDDEN', 'You do not have permission to view this health record', http_status=403)

        return record.to_dict(), None
