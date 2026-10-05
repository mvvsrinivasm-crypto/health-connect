"""
Tests for Health Camp events CRUD and status changes.
"""

from datetime import date, time, timedelta


def get_admin_token(client):
    res = client.post('/api/auth/register', json={
        'email': 'admin_test@healthconnect.org',
        'password': 'AdminPassword@123',
        'full_name': 'Admin Test',
        'role': 'admin'
    })
    return res.get_json()['access_token']


def test_create_and_get_event(client):
    """Admin can create event, public can view it."""
    token = get_admin_token(client)
    tomorrow = (date.today() + timedelta(days=1)).strftime('%Y-%m-%d')

    create_res = client.post('/api/events', json={
        'title': 'Test General Health Camp',
        'description': 'Comprehensive health screening and vitals checkup.',
        'venue': 'Community Center Hall A',
        'date': tomorrow,
        'start_time': '09:00',
        'end_time': '13:00',
        'capacity': 10,
        'status': 'open'
    }, headers={'Authorization': f'Bearer {token}'})

    assert create_res.status_code == 201
    event_id = create_res.get_json()['event']['id']

    # Get event details publicly
    get_res = client.get(f'/api/events/{event_id}')
    assert get_res.status_code == 200
    assert get_res.get_json()['event']['title'] == 'Test General Health Camp'
    assert get_res.get_json()['event']['spots_remaining'] == 10
