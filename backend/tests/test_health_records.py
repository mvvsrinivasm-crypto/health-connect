"""
Phase 4 Acceptance Tests — Health Checkup Records.

Tests cover:
  AC-4.1  Staff creates health record for completed token
  AC-4.2  Cannot create record for non-done token
  AC-4.3  Patient views their own records
  AC-4.4  Patient cannot view another patient's records (403)
  AC-4.5  Staff views all records for an event
  AC-4.6  BMI auto-calculated from weight and height
  AC-4.7  Unauthenticated user cannot access health records
"""

import pytest

from app.extensions import db
from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking
from app.models.token import Token
from app.models.health_record import HealthRecord


def _register_login(client, app, email, password, role='patient', name='Test User'):
    """Create user (if not exists) and return JWT access token."""
    with app.app_context():
        if not User.query.filter_by(email=email).first():
            u = User(email=email, full_name=name, role=role)
            u.set_password(password)
            db.session.add(u)
            db.session.commit()
    res = client.post('/api/auth/login', json={'email': email, 'password': password})
    assert res.status_code == 200, f"Login failed for {email}: {res.json}"
    return res.json['access_token']


# Module-level storage populated once by setup_fixture
_STATE = {}


@pytest.fixture(scope='module', autouse=True)
def setup_module_state(session_client, app):
    """Set up test users, event, bookings, and tokens using session_client."""
    client = session_client

    # Tokens
    admin_token = _register_login(client, app, 'hr_admin@test.com', 'Pass123!', 'admin', 'HR Admin')
    staff_token = _register_login(client, app, 'hr_staff@test.com', 'Pass123!', 'staff', 'Dr. Staff')
    pat1_token = _register_login(client, app, 'hr_pat1@test.com', 'Pass123!', 'patient', 'Patient One')
    pat2_token = _register_login(client, app, 'hr_pat2@test.com', 'Pass123!', 'patient', 'Patient Two')

    # Get User IDs
    with app.app_context():
        pat1_id = User.query.filter_by(email='hr_pat1@test.com').first().id
        pat2_id = User.query.filter_by(email='hr_pat2@test.com').first().id
        staff_id = User.query.filter_by(email='hr_staff@test.com').first().id

    # Create Event
    payload = {
        'title': 'Health Checkup Event Test',
        'description': 'Event for testing health checkup records',
        'venue': 'Clinic Hall 1',
        'date': '2030-07-01',
        'start_time': '09:00',
        'end_time': '17:00',
        'capacity': 20,
        'avg_consultation_time': 10,
        'event_type': 'Health Camp',
    }
    res = client.post('/api/events', json=payload, headers={'Authorization': f'Bearer {admin_token}'})
    assert res.status_code == 201
    event_id = res.json['event']['id']

    # Open Event
    client.patch(f'/api/events/{event_id}/status', json={'status': 'open'}, headers={'Authorization': f'Bearer {admin_token}'})

    # Book patient 1
    res1 = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {pat1_token}'})
    assert res1.status_code == 201
    tok1_id = res1.json['booking']['token']['id']

    # Book patient 2
    res2 = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {pat2_token}'})
    assert res2.status_code == 201
    tok2_id = res2.json['booking']['token']['id']


    # Mark token 1 as done via queue endpoints
    client.post(f'/api/queue/{event_id}/next', headers={'Authorization': f'Bearer {staff_token}'})  # calls tok1
    client.post(f'/api/queue/{event_id}/done/{tok1_id}', headers={'Authorization': f'Bearer {staff_token}'})  # marks tok1 done

    _STATE['admin_token'] = admin_token
    _STATE['staff_token'] = staff_token
    _STATE['pat1_token'] = pat1_token
    _STATE['pat2_token'] = pat2_token
    _STATE['pat1_id'] = pat1_id
    _STATE['pat2_id'] = pat2_id
    _STATE['staff_id'] = staff_id
    _STATE['event_id'] = event_id
    _STATE['tok1_id'] = tok1_id
    _STATE['tok2_id'] = tok2_id


class TestHealthRecords:

    def test_ac_4_2_cannot_create_record_for_waiting_token(self, session_client):
        """AC-4.2: Attempting to create a health record for a waiting/non-done token returns 400."""
        tok2_id = _STATE['tok2_id']
        staff_token = _STATE['staff_token']

        payload = {
            'token_id': tok2_id,
            'blood_pressure_systolic': 120,
            'blood_pressure_diastolic': 80,
            'heart_rate': 72,
            'weight_kg': 70.0,
            'height_cm': 175.0,
        }
        res = session_client.post(
            '/api/health-records',
            json=payload,
            headers={'Authorization': f'Bearer {staff_token}'}
        )
        assert res.status_code == 400
        assert res.json['error']['code'] == 'INVALID_TOKEN_STATUS'

    def test_ac_4_1_and_4_6_staff_creates_record_and_bmi_calculated(self, session_client):
        """AC-4.1 & AC-4.6: Staff creates health record for completed token, BMI is auto-calculated."""
        tok1_id = _STATE['tok1_id']
        staff_token = _STATE['staff_token']

        payload = {
            'token_id': tok1_id,
            'blood_pressure_systolic': 120,
            'blood_pressure_diastolic': 80,
            'heart_rate': 72,
            'temperature': 98.6,
            'weight_kg': 70.0,
            'height_cm': 175.0,
            'blood_sugar': 95.0,
            'spo2': 99.0,
            'notes': 'Normal checkup, patient healthy.'
        }
        res = session_client.post(
            '/api/health-records',
            json=payload,
            headers={'Authorization': f'Bearer {staff_token}'}
        )
        assert res.status_code == 201
        data = res.json['health_record']

        assert data['token_id'] == tok1_id
        assert data['patient_id'] == _STATE['pat1_id']
        assert data['blood_pressure'] == '120/80'
        assert data['heart_rate'] == 72

        # 70 / (1.75 * 1.75) = 22.86
        assert data['bmi'] == 22.86
        _STATE['record_id'] = data['id']

    def test_cannot_create_duplicate_record_for_same_token(self, session_client):
        """Cannot create two health records for the exact same token (409 Conflict)."""
        tok1_id = _STATE['tok1_id']
        staff_token = _STATE['staff_token']

        payload = {
            'token_id': tok1_id,
            'blood_pressure_systolic': 130,
            'blood_pressure_diastolic': 85,
        }
        res = session_client.post(
            '/api/health-records',
            json=payload,
            headers={'Authorization': f'Bearer {staff_token}'}
        )
        assert res.status_code == 409
        assert res.json['error']['code'] == 'RECORD_ALREADY_EXISTS'

    def test_ac_4_3_patient_views_own_records(self, session_client):
        """AC-4.3: Patient views their own health records."""
        pat1_token = _STATE['pat1_token']

        res = session_client.get(
            '/api/health-records/my-records',
            headers={'Authorization': f'Bearer {pat1_token}'}
        )
        assert res.status_code == 200
        records = res.json['health_records']
        assert len(records) >= 1
        assert records[0]['patient_id'] == _STATE['pat1_id']
        assert records[0]['bmi'] == 22.86

    def test_ac_4_4_patient_cannot_view_other_patient_record(self, session_client):
        """AC-4.4: Patient 2 tries to access Patient 1's record by ID and gets 403 Forbidden."""
        pat2_token = _STATE['pat2_token']
        record_id = _STATE['record_id']

        res = session_client.get(
            f'/api/health-records/{record_id}',
            headers={'Authorization': f'Bearer {pat2_token}'}
        )
        assert res.status_code == 403
        assert res.json['error']['code'] == 'FORBIDDEN'

    def test_ac_4_5_staff_views_all_event_records(self, session_client):
        """AC-4.5: Staff views all health records for a specific event."""
        staff_token = _STATE['staff_token']
        event_id = _STATE['event_id']

        res = session_client.get(
            f'/api/health-records/event/{event_id}',
            headers={'Authorization': f'Bearer {staff_token}'}
        )
        assert res.status_code == 200
        records = res.json['health_records']
        assert len(records) >= 1
        assert records[0]['event_id'] == event_id

    def test_ac_4_7_unauthenticated_access_denied(self, session_client):
        """AC-4.7: Request without token gets 401 Unauthorized."""
        res = session_client.get('/api/health-records/my-records')
        assert res.status_code == 401

        res = session_client.post('/api/health-records', json={'token_id': 1})
        assert res.status_code == 401
