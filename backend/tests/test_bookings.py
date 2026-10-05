"""
Tests for Booking and Digital Token generation.
"""

from datetime import date, timedelta
import uuid


def setup_open_event(client, capacity=2):
    """Helper to create an admin user and an open health camp event."""
    unique_id = uuid.uuid4().hex[:6]
    admin_token = client.post('/api/auth/register', json={
        'email': f'admin_{unique_id}@healthconnect.org',
        'password': 'Password@123',
        'full_name': 'Admin B',
        'role': 'admin'
    }).get_json()['access_token']

    tomorrow = (date.today() + timedelta(days=1)).strftime('%Y-%m-%d')
    event_res = client.post('/api/events', json={
        'title': f'Booking Test Camp {unique_id}',
        'description': 'Health screening event for testing bookings.',
        'venue': 'Clinic Hall 1',
        'date': tomorrow,
        'start_time': '09:00',
        'end_time': '12:00',
        'capacity': capacity,
        'status': 'open'
    }, headers={'Authorization': f'Bearer {admin_token}'})

    return event_res.get_json()['event']['id']


def get_patient_token(client, email):
    unique_id = uuid.uuid4().hex[:6]
    res = client.post('/api/auth/register', json={
        'email': f'{unique_id}_{email}',
        'password': 'Password@123',
        'full_name': 'Test Patient',
        'role': 'patient'
    })
    return res.get_json()['access_token']


def test_booking_creates_digital_token(client):
    """Patient booking an event generates digital token HC-XX-001."""
    event_id = setup_open_event(client, capacity=5)
    patient_token = get_patient_token(client, 'p1@test.org')

    book_res = client.post(f'/api/events/{event_id}/book', headers={
        'Authorization': f'Bearer {patient_token}'
    })
    assert book_res.status_code == 201
    booking = book_res.get_json()['booking']
    assert booking['token'] is not None
    assert booking['token']['token_number'].startswith('HC-')
    assert booking['token']['sequence_number'] == 1


def test_prevent_duplicate_active_booking(client):
    """Patient cannot book the same event twice."""
    event_id = setup_open_event(client, capacity=5)
    patient_token = get_patient_token(client, 'p_dup@test.org')

    res1 = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {patient_token}'})
    assert res1.status_code == 201

    res2 = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {patient_token}'})
    assert res2.status_code == 409
    assert res2.get_json()['error']['code'] == 'DUPLICATE_BOOKING'


def test_capacity_exceeded_rejection(client):
    """Booking is rejected when camp reaches maximum capacity."""
    event_id = setup_open_event(client, capacity=1)
    patient1 = get_patient_token(client, 'p_cap1@test.org')
    patient2 = get_patient_token(client, 'p_cap2@test.org')

    # First booking succeeds
    client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {patient1}'})

    # Second booking fails
    res2 = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {patient2}'})
    assert res2.status_code == 409
    assert res2.get_json()['error']['code'] == 'CAPACITY_EXCEEDED'


def test_cancel_booking(client):
    """Patient can cancel active booking and free token."""
    event_id = setup_open_event(client, capacity=5)
    patient = get_patient_token(client, 'p_cancel@test.org')

    book_res = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {patient}'})
    booking_id = book_res.get_json()['booking']['id']

    cancel_res = client.post(f'/api/bookings/{booking_id}/cancel', headers={'Authorization': f'Bearer {patient}'})
    assert cancel_res.status_code == 200
    assert cancel_res.get_json()['booking']['status'] == 'cancelled'
