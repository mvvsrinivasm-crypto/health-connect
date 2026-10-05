"""
Acceptance tests for Phase 6: Real-Time Notification Engine.
"""

import pytest
from app.models.notification import Notification

_STATE = {}


@pytest.fixture(autouse=True, scope='module')
def setup_notification_test_data(session_client):
    """
    Setup fixture creating admin, staff, and patient users.
    Uses session_client.
    """
    # 1. Register Patient
    res = session_client.post('/api/auth/register', json={
        'email': 'notif_patient@example.com',
        'password': 'Password123!',
        'full_name': 'Notification Patient',
        'phone': '9876541111',
        'role': 'patient'
    })
    assert res.status_code == 201
    _STATE['patient_token'] = res.json['access_token']
    _STATE['patient_id'] = res.json['user']['id']

    # 2. Register Admin
    res = session_client.post('/api/auth/register', json={
        'email': 'notif_admin@example.com',
        'password': 'Password123!',
        'full_name': 'Notification Admin',
        'phone': '9876542222',
        'role': 'admin'
    })
    assert res.status_code == 201
    _STATE['admin_token'] = res.json['access_token']

    # 3. Register Staff
    res = session_client.post('/api/auth/register', json={
        'email': 'notif_staff@example.com',
        'password': 'Password123!',
        'full_name': 'Notification Staff',
        'phone': '9876543333',
        'role': 'staff'
    })
    assert res.status_code == 201
    _STATE['staff_token'] = res.json['access_token']

    # 4. Create & publish event
    res = session_client.post('/api/events', json={
        'title': 'Notification Health Camp',
        'description': 'Camp for testing automated triggers',
        'venue': 'Community Hall 5',
        'date': '2026-12-01',
        'start_time': '10:00',
        'end_time': '16:00',
        'capacity': 100
    }, headers={'Authorization': f"Bearer {_STATE['admin_token']}"})
    assert res.status_code == 201
    _STATE['event_id'] = res.json['event']['id']

    session_client.patch(
        f"/api/events/{_STATE['event_id']}/status",
        json={'status': 'open'},
        headers={'Authorization': f"Bearer {_STATE['admin_token']}"}
    )


def test_booking_triggers_notification(session_client):
    """Test that booking an event automatically creates a booking_confirmed notification."""
    res = session_client.post(
        f"/api/events/{_STATE['event_id']}/book",
        headers={'Authorization': f"Bearer {_STATE['patient_token']}"}
    )
    assert res.status_code == 201
    _STATE['token_id'] = res.json['booking']['token']['id']

    # Query notifications
    res = session_client.get('/api/notifications', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 200
    data = res.json
    assert data['unread_count'] >= 1
    booking_notif = next((n for n in data['notifications'] if n['type'] == 'booking_confirmed'), None)
    assert booking_notif is not None
    assert 'Booking Confirmed' in booking_notif['title']
    _STATE['booking_notif_id'] = booking_notif['id']


def test_queue_call_triggers_notification(session_client):
    """Test that calling a token creates a queue_called notification for the patient."""
    res = session_client.post(
        f"/api/queue/{_STATE['event_id']}/next",
        headers={'Authorization': f"Bearer {_STATE['staff_token']}"}
    )
    assert res.status_code == 200

    res = session_client.get('/api/notifications', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 200
    data = res.json
    called_notif = next((n for n in data['notifications'] if n['type'] == 'queue_called'), None)
    assert called_notif is not None
    assert 'Token Called' in called_notif['title']


def test_health_record_triggers_notification(session_client):
    """Test that saving a health record creates a health_record_ready notification."""
    # Mark token done first
    session_client.post(
        f"/api/queue/{_STATE['event_id']}/done/{_STATE['token_id']}",
        headers={'Authorization': f"Bearer {_STATE['staff_token']}"}
    )

    # Save vitals
    res = session_client.post('/api/health-records', json={
        'token_id': _STATE['token_id'],
        'height_cm': 170.0,
        'weight_kg': 70.0,
        'blood_pressure_systolic': 120,
        'blood_pressure_diastolic': 80,
        'blood_sugar': 95.0,
        'notes': 'Normal checkup.'
    }, headers={'Authorization': f"Bearer {_STATE['staff_token']}"})
    assert res.status_code == 201

    res = session_client.get('/api/notifications', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 200
    data = res.json
    record_notif = next((n for n in data['notifications'] if n['type'] == 'health_record_ready'), None)
    assert record_notif is not None
    assert 'Health Checkup Record Available' in record_notif['title']


def test_mark_single_notification_read(session_client):
    """Test marking a single notification as read."""
    notif_id = _STATE['booking_notif_id']
    res = session_client.patch(
        f"/api/notifications/{notif_id}/read",
        headers={'Authorization': f"Bearer {_STATE['patient_token']}"}
    )
    assert res.status_code == 200
    assert res.json['is_read'] is True


def test_mark_all_notifications_read(session_client):
    """Test marking all notifications as read."""
    res = session_client.patch(
        '/api/notifications/read-all',
        headers={'Authorization': f"Bearer {_STATE['patient_token']}"}
    )
    assert res.status_code == 200

    res = session_client.get('/api/notifications', headers={'Authorization': f"Bearer {_STATE['patient_token']}"})
    assert res.status_code == 200
    assert res.json['unread_count'] == 0


def test_unauthenticated_notifications(session_client):
    """Test 401 on notifications endpoint without token."""
    res = session_client.get('/api/notifications')
    assert res.status_code == 401
