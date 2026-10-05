"""
Acceptance tests for Phase 7: Patient Dashboard API.
"""

import pytest

_STATE = {}


@pytest.fixture(autouse=True, scope='module')
def setup_dashboard_test_data(session_client):
    """
    Module fixture initializing patient, admin, staff, and active token setup.
    """
    # 1. Register Patient
    res = session_client.post('/api/auth/register', json={
        'email': 'dash_patient@example.com',
        'password': 'Password123!',
        'full_name': 'Dashboard Test Patient',
        'phone': '9811111111',
        'role': 'patient'
    })
    assert res.status_code == 201
    _STATE['patient_token'] = res.json['access_token']
    _STATE['patient_id'] = res.json['user']['id']

    # 2. Register Admin
    res = session_client.post('/api/auth/register', json={
        'email': 'dash_admin@example.com',
        'password': 'Password123!',
        'full_name': 'Dashboard Admin',
        'phone': '9822222222',
        'role': 'admin'
    })
    assert res.status_code == 201
    _STATE['admin_token'] = res.json['access_token']

    # 3. Create & publish event
    res = session_client.post('/api/events', json={
        'title': 'Wellness Overview Camp',
        'description': 'Camp for testing patient dashboard integration',
        'venue': 'Wellness Center Main Hall',
        'date': '2026-12-15',
        'start_time': '08:30',
        'end_time': '16:30',
        'capacity': 50
    }, headers={'Authorization': f"Bearer {_STATE['admin_token']}"})
    assert res.status_code == 201
    _STATE['event_id'] = res.json['event']['id']

    session_client.patch(
        f"/api/events/{_STATE['event_id']}/status",
        json={'status': 'open'},
        headers={'Authorization': f"Bearer {_STATE['admin_token']}"}
    )

    # 4. Book event
    res = session_client.post(
        f"/api/events/{_STATE['event_id']}/book",
        headers={'Authorization': f"Bearer {_STATE['patient_token']}"}
    )
    assert res.status_code == 201
    _STATE['token_id'] = res.json['booking']['token']['id']


def test_get_patient_dashboard_summary(session_client):
    """Test retrieving aggregated patient dashboard summary."""
    res = session_client.get(
        '/api/patient/dashboard',
        headers={'Authorization': f"Bearer {_STATE['patient_token']}"}
    )
    assert res.status_code == 200
    data = res.json

    assert 'patient' in data
    assert data['patient']['email'] == 'dash_patient@example.com'
    assert 'active_token' in data
    assert data['active_token']['token_id'] == _STATE['token_id']
    assert 'nutrition_summary' in data
    assert 'stats' in data
    assert data['stats']['total_bookings'] >= 1


def test_get_dashboard_unauthenticated(session_client):
    """Test 401 when calling dashboard without auth token."""
    res = session_client.get('/api/patient/dashboard')
    assert res.status_code == 401
