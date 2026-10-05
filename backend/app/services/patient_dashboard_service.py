"""
Patient Dashboard Service — Aggregates live queue status, vitals, nutrition goals, and health history.
"""

from ..extensions import db
from ..models.user import User
from ..models.booking import Booking
from ..models.health_record import HealthRecord
from .queue_service import QueueService
from .health_service import HealthRecordService
from .nutrition_service import NutritionService
from ..utils.errors import api_error


class PatientDashboardService:

    @staticmethod
    def get_dashboard_summary(patient_id):
        """
        Aggregate patient summary data into a single payload in at most 4 queries.
        """
        from sqlalchemy.orm import joinedload
        from sqlalchemy import func, select
        
        # Query 1: Patient and total counts
        patient = db.session.get(User, patient_id)
        if not patient:
            return None, api_error('USER_NOT_FOUND', 'Patient user not found', http_status=404)
            
        total_bookings = db.session.scalar(
            select(func.count(Booking.id)).where(Booking.patient_id == patient_id)
        ) or 0
        total_records = db.session.scalar(
            select(func.count(HealthRecord.id)).where(HealthRecord.patient_id == patient_id)
        ) or 0

        # Query 2: Active Token & Event
        active_booking = (
            Booking.query
            .options(joinedload(Booking.token), joinedload(Booking.event))
            .filter_by(patient_id=patient_id)
            .filter(Booking.status != 'cancelled')
            .order_by(Booking.booking_time.desc())
            .first()
        )

        active_token_info = None
        if active_booking and active_booking.token:
            token = active_booking.token
            if token.status in ['waiting', 'called', 'in_progress']:
                # Query 3: Queue info (tokens ahead and currently serving)
                from ..models.token import Token
                
                # We can do this in 1 query: count tokens ahead, and find currently serving
                queue_stats = db.session.execute(
                    select(
                        func.count(Token.id).filter(
                            Token.event_id == token.event_id,
                            Token.sequence_number < token.sequence_number,
                            Token.status.in_(['waiting', 'called', 'in_progress'])
                        ),
                        func.max(Token.token_number).filter(
                            Token.event_id == token.event_id,
                            Token.status.in_(['called', 'in_progress'])
                        )
                    )
                ).first()
                
                tokens_ahead = queue_stats[0] or 0
                currently_serving = queue_stats[1]
                eta_minutes = tokens_ahead * (active_booking.event.avg_consultation_time if active_booking.event else 10)

                active_token_info = {
                    'booking_id': active_booking.id,
                    'token_id': token.id,
                    'token_number': token.token_number,
                    'status': token.status,
                    'event_id': token.event_id,
                    'event_title': active_booking.event.title if active_booking.event else None,
                    'venue': active_booking.event.venue if active_booking.event else None,
                    'queue_position': tokens_ahead + 1,
                    'tokens_ahead': tokens_ahead,
                    'eta_minutes': eta_minutes,
                    'currently_serving': currently_serving
                }

        # Query 4: Latest Health Checkup Vitals
        latest_record = (
            HealthRecord.query
            .options(joinedload(HealthRecord.patient), joinedload(HealthRecord.event), joinedload(HealthRecord.token), joinedload(HealthRecord.recorded_by))
            .filter_by(patient_id=patient_id)
            .order_by(HealthRecord.created_at.desc())
            .first()
        )
        latest_vitals = latest_record.to_dict() if latest_record else None

        # Compute Nutrition Summary from already-fetched record (0 queries)
        nutrition_data, _ = NutritionService.generate_from_record(latest_record)

        return {
            'patient': {
                'id': patient.id,
                'full_name': patient.full_name,
                'email': patient.email,
                'phone': patient.phone
            },
            'active_token': active_token_info,
            'latest_vitals': latest_vitals,
            'nutrition_summary': {
                'has_records': nutrition_data.get('has_records', False),
                'vitals_summary': nutrition_data.get('vitals_summary', {}),
                'macro_targets': nutrition_data.get('macro_targets', {}),
                'top_recommended_foods': nutrition_data.get('recommended_foods', [])[:3],
                'health_tips': nutrition_data.get('health_tips', [])[:2]
            },
            'stats': {
                'total_records': total_records,
                'total_bookings': total_bookings
            }
        }, None
