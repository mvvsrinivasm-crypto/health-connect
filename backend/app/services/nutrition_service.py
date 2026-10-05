"""
Nutrition service integrating patient health history with ML Nutrition Engine.
"""

from app.models.health_record import HealthRecord
from app.ml.nutrition_engine import NutritionEngine, FOOD_DATABASE, UNHEALTHY_FOODS_DATABASE

class NutritionService:
    @staticmethod
    def generate_from_record(latest_record):
        """Generates recommendations from an already-fetched record object to save queries."""
        if not latest_record:
            # Fallback for patient with no health checkup records yet
            default_vitals = {
                "bmi": 22.0,
                "bp_systolic": 120,
                "bp_diastolic": 80,
                "blood_sugar_fasting": 90,
                "blood_sugar_random": 110,
                "weight": 65.0,
                "height": 170.0
            }
            rec_data = NutritionEngine.generate_recommendations(default_vitals)
            rec_data["has_records"] = False
            rec_data["notice"] = "No health checkup records found on file. Displaying standard healthy diet guidelines. Complete a health checkup to unlock tailored recommendations."
            return rec_data, None

        vitals = {
            "bmi": latest_record.bmi,
            "bp_systolic": latest_record.blood_pressure_systolic,
            "bp_diastolic": latest_record.blood_pressure_diastolic,
            "blood_sugar_fasting": latest_record.blood_sugar,
            "blood_sugar_random": None,
            "weight": latest_record.weight_kg,
            "height": latest_record.height_cm
        }

        rec_data = NutritionEngine.generate_recommendations(vitals)
        rec_data["has_records"] = True
        rec_data["last_checkup_date"] = latest_record.created_at.isoformat() if latest_record.created_at else None
        rec_data["record_id"] = latest_record.id
        return rec_data, None

    @staticmethod
    def get_recommendations(patient_id):
        """
        Retrieves latest health record for patient and generates ML nutrition recommendations.
        """
        latest_record = (
            HealthRecord.query
            .filter_by(patient_id=patient_id)
            .order_by(HealthRecord.created_at.desc())
            .first()
        )

        if not latest_record:
            # Fallback for patient with no health checkup records yet
            default_vitals = {
                "bmi": 22.0,
                "bp_systolic": 120,
                "bp_diastolic": 80,
                "blood_sugar_fasting": 90,
                "blood_sugar_random": 110,
                "weight": 65.0,
                "height": 170.0
            }
            rec_data = NutritionEngine.generate_recommendations(default_vitals)
            rec_data["has_records"] = False
            rec_data["notice"] = "No health checkup records found on file. Displaying standard healthy diet guidelines. Complete a health checkup to unlock tailored recommendations."
            return rec_data, None

        vitals = {
            "bmi": latest_record.bmi,
            "bp_systolic": latest_record.blood_pressure_systolic,
            "bp_diastolic": latest_record.blood_pressure_diastolic,
            "blood_sugar_fasting": latest_record.blood_sugar,
            "blood_sugar_random": None,
            "weight": latest_record.weight_kg,
            "height": latest_record.height_cm
        }

        rec_data = NutritionEngine.generate_recommendations(vitals)
        rec_data["has_records"] = True
        rec_data["last_checkup_date"] = latest_record.created_at.isoformat() if latest_record.created_at else None
        rec_data["record_id"] = latest_record.id
        return rec_data, None

    @staticmethod
    def get_food_database():
        return {
            "recommended_foods": FOOD_DATABASE,
            "unhealthy_foods": UNHEALTHY_FOODS_DATABASE
        }, None
