"""
Acceptance tests for Phase 5: ML Nutrition Engine & API.
"""

import pytest
from app.ml.nutrition_engine import NutritionEngine
from app.models.health_record import HealthRecord
from app.models.token import Token
from app.extensions import db

# Module-level state shared across stateful tests
_STATE = {}

@pytest.fixture(autouse=True, scope='module')
def setup_nutrition_data(session_client):
    """
    Module fixture setting up a patient and a completed health checkup record.
    Uses session_client for state persistence.
    """
    # 1. Register Patient
    res = session_client.post('/api/auth/register', json={
        'email': 'nutrition_patient@example.com',
        'password': 'Password123!',
        'full_name': 'Nutrition Test Patient',
        'phone': '9876543299',
        'role': 'patient'
    })
    assert res.status_code == 201
    _STATE['patient_token'] = res.json['access_token']
    _STATE['patient_id'] = res.json['user']['id']

    # 2. Register Admin to create event
    res = session_client.post('/api/auth/register', json={
        'email': 'nutrition_admin@example.com',
        'password': 'Password123!',
        'full_name': 'Nutrition Admin User',
        'phone': '9876543287',
        'role': 'admin'
    })
    assert res.status_code == 201
    _STATE['admin_token'] = res.json['access_token']

    # 3. Register Staff to create Health Record
    res = session_client.post('/api/auth/register', json={
        'email': 'nutrition_staff@example.com',
        'password': 'Password123!',
        'full_name': 'Nutrition Staff User',
        'phone': '9876543288',
        'role': 'staff'
    })
    assert res.status_code == 201
    _STATE['staff_token'] = res.json['access_token']

    # 4. Create event and token so we can link a completed HealthRecord
    res = session_client.post('/api/events', json={
        'title': 'Nutrition Checkup Camp',
        'description': 'Camp for testing nutrition recommendations',
        'venue': 'Health Center 1',
        'date': '2026-11-01',
        'start_time': '09:00',
        'end_time': '17:00',
        'capacity': 50
    }, headers={'Authorization': f"Bearer {_STATE['admin_token']}"})
    assert res.status_code == 201
    event_id = res.json['event']['id']

    # Publish event
    session_client.patch(f'/api/events/{event_id}/status', json={'status': 'open'}, headers={'Authorization': f"Bearer {_STATE['admin_token']}"})

    # Book event as patient
    res = session_client.post(f'/api/events/{event_id}/book', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 201
    token_id = res.json['booking']['token']['id']

    # Progress token to done so health record can be attached
    session_client.post(f'/api/queue/{event_id}/next', headers={'Authorization': f"Bearer {_STATE['staff_token']}"})
    session_client.post(f'/api/queue/{event_id}/done/{token_id}', headers={'Authorization': f"Bearer {_STATE['staff_token']}"})

    _STATE['event_id'] = event_id
    _STATE['token_id'] = token_id


def test_nutrition_engine_unit():
    """Unit test for NutritionEngine calculations and classifications."""
    assert NutritionEngine.classify_bmi(17.5)[0] == 'underweight'
    assert NutritionEngine.classify_bmi(22.0)[0] == 'normal'
    assert NutritionEngine.classify_bmi(27.5)[0] == 'overweight'
    assert NutritionEngine.classify_bmi(32.0)[0] == 'obese'

    assert NutritionEngine.classify_bp(115, 75)[0] == 'normal'
    assert NutritionEngine.classify_bp(135, 85)[0] == 'hypertension_stage1'
    assert NutritionEngine.classify_bp(145, 95)[0] == 'hypertension_stage2'

    assert NutritionEngine.classify_sugar(95, None)[0] == 'normal'
    assert NutritionEngine.classify_sugar(110, None)[0] == 'prediabetes'
    assert NutritionEngine.classify_sugar(140, None)[0] == 'diabetes'

    # Test recommendation output for diabetic + hypertensive profile
    vitals = {
        'bmi': 28.5,
        'bp_systolic': 138,
        'bp_diastolic': 88,
        'blood_sugar_fasting': 130,
        'weight': 80.0,
        'height': 168.0
    }
    recs = NutritionEngine.generate_recommendations(vitals)
    assert recs['vitals_summary']['risk_flags']['hypertension'] is True
    assert recs['vitals_summary']['risk_flags']['diabetes'] is True
    assert recs['vitals_summary']['risk_flags']['overweight'] is True
    assert recs['macro_targets']['max_sodium_mg'] == 1500
    assert len(recs['recommended_foods']) > 0
    assert len(recs['health_tips']) > 0


def test_get_recommendations_without_record(session_client):
    """Test getting recommendations for a user with no health records (fallback response)."""
    # Register new isolated patient with no health records
    res = session_client.post('/api/auth/register', json={
        'email': 'new_patient_no_record@example.com',
        'password': 'Password123!',
        'full_name': 'No Record Patient',
        'phone': '9876543277',
        'role': 'patient'
    })
    token = res.json['access_token']

    res = session_client.get('/api/nutrition/recommendations', headers={'Authorization': f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json
    assert data['has_records'] is False
    assert 'notice' in data
    assert len(data['recommended_foods']) > 0


def test_get_recommendations_with_vitals_record(session_client):
    """Test getting personalized recommendations after a staff member logs vitals."""
    # 1. Staff logs vitals with hypertensive & prediabetic values
    res = session_client.post('/api/health-records', json={
        'token_id': _STATE['token_id'],
        'height_cm': 175.0,
        'weight_kg': 88.0,
        'blood_pressure_systolic': 136,
        'blood_pressure_diastolic': 86,
        'blood_sugar': 115.0,
        'heart_rate': 78,
        'spo2': 98.0,
        'notes': 'Slightly high blood pressure and fasting blood sugar.'
    }, headers={'Authorization': f"Bearer {_STATE['staff_token']}"})
    assert res.status_code == 201

    # 2. Patient queries recommendations
    res = session_client.get('/api/nutrition/recommendations', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 200
    data = res.json
    assert data['has_records'] is True
    assert data['vitals_summary']['risk_flags']['hypertension'] is True
    assert data['vitals_summary']['risk_flags']['diabetes'] is True
    assert data['vitals_summary']['risk_flags']['overweight'] is True
    assert data['macro_targets']['max_sodium_mg'] == 1500
    assert len(data['health_tips']) > 0


def test_get_food_database(session_client):
    """Test fetching the categorized food database."""
    res = session_client.get('/api/nutrition/foods', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 200
    data = res.json
    assert 'recommended_foods' in data
    assert 'unhealthy_foods' in data
    assert len(data['recommended_foods']) > 0
    assert len(data['unhealthy_foods']) > 0


def test_nutrition_unauthenticated(session_client):
    """Test 401 when calling endpoints without JWT token."""
    res = session_client.get('/api/nutrition/recommendations')
    assert res.status_code == 401
    res = session_client.get('/api/nutrition/foods')
    assert res.status_code == 401
