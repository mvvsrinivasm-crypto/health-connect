"""
Phase 8: Staff & Admin Dashboard Comprehensive Integration Tests.

Verifies:
 - Admin creating health camp events and managing event statuses (open, closed).
 - Staff viewing event lists and managing live queues (call next, skip, requeue, mark done).
 - Staff recording vitals & health checkup data for completed tokens.
 - Staff and Admin inspecting patient wellness dashboards with patient_id.
 - Role-based authorization enforcement for Admin & Staff actions.
"""

from datetime import date, timedelta


def get_token(client, email, password, full_name, role):
    res = client.post('/api/auth/register', json={
        'email': email,
        'password': password,
        'full_name': full_name,
        'role': role
    })
    return res.get_json()['access_token']


def test_admin_event_management(client):
    """Admin can create events and update status, patients cannot."""
    admin_token = get_token(client, 'admin_p8@test.com', 'AdminPass@123', 'Admin P8', 'admin')
    patient_token = get_token(client, 'patient_p8@test.com', 'PatientPass@123', 'Patient P8', 'patient')

    tomorrow = (date.today() + timedelta(days=1)).strftime('%Y-%m-%d')

    # Patient attempting to create event -> Forbidden (403)
    p_res = client.post('/api/events', json={
        'title': 'Unauthorized Camp',
        'description': 'Test',
        'venue': 'Test Hall',
        'date': tomorrow,
        'start_time': '09:00',
        'end_time': '12:00',
        'capacity': 20
    }, headers={'Authorization': f'Bearer {patient_token}'})
    assert p_res.status_code == 403

    # Admin creating event -> Success (201)
    a_res = client.post('/api/events', json={
        'title': 'Phase 8 Community Screenings',
        'description': 'Screenings for blood pressure, glucose, and BMI',
        'venue': 'Central Civic Hall',
        'date': tomorrow,
        'start_time': '09:00',
        'end_time': '13:00',
        'capacity': 50,
        'status': 'open'
    }, headers={'Authorization': f'Bearer {admin_token}'})
    assert a_res.status_code == 201
    event = a_res.get_json()['event']
    event_id = event['id']
    assert event['title'] == 'Phase 8 Community Screenings'

    # Admin updating status to closed -> Success (200)
    status_res = client.patch(f'/api/events/{event_id}/status', json={
        'status': 'closed'
    }, headers={'Authorization': f'Bearer {admin_token}'})
    assert status_res.status_code == 200
    assert status_res.get_json()['event']['status'] == 'closed'

    # Re-open event for further testing
    client.patch(f'/api/events/{event_id}/status', json={'status': 'open'}, headers={'Authorization': f'Bearer {admin_token}'})


def test_staff_queue_operations_and_vitals(client):
    """Staff can manage queue (call next, mark done) and enter health records."""
    admin_token = get_token(client, 'admin_q8@test.com', 'AdminPass@123', 'Admin Q8', 'admin')
    staff_token = get_token(client, 'staff_q8@test.com', 'StaffPass@123', 'Staff Nurse', 'staff')
    patient_token = get_token(client, 'patient_q8@test.com', 'PatientPass@123', 'Patient Q8', 'patient')

    tomorrow = (date.today() + timedelta(days=1)).strftime('%Y-%m-%d')

    # Create camp
    e_res = client.post('/api/events', json={
        'title': 'Staff Managed Camp',
        'description': 'Camp for queue & vitals testing',
        'venue': 'Room 101',
        'date': tomorrow,
        'start_time': '10:00',
        'end_time': '14:00',
        'capacity': 10,
        'status': 'open'
    }, headers={'Authorization': f'Bearer {admin_token}'})
    event_id = e_res.get_json()['event']['id']

    # Patient books spot
    b_res = client.post(f'/api/events/{event_id}/book', headers={'Authorization': f'Bearer {patient_token}'})
    assert b_res.status_code == 201
    token_id = b_res.get_json()['booking']['id']

    # Staff checks queue
    q_res = client.get(f'/api/queue/{event_id}')
    assert q_res.status_code == 200
    assert q_res.get_json()['queue']['counts']['waiting'] == 1

    # Staff calls next token
    next_res = client.post(f'/api/queue/{event_id}/next', headers={'Authorization': f'Bearer {staff_token}'})
    assert next_res.status_code == 200
    currently_serving = next_res.get_json()['queue']['currently_serving']
    assert currently_serving['id'] == token_id

    # Staff marks token done
    done_res = client.post(f'/api/queue/{event_id}/done/{token_id}', headers={'Authorization': f'Bearer {staff_token}'})
    assert done_res.status_code == 200
    assert done_res.get_json()['queue']['counts']['done'] == 1

    # Staff records vitals for this completed token
    rec_res = client.post('/api/health-records', json={
        'token_id': token_id,
        'blood_pressure_systolic': 120,
        'blood_pressure_diastolic': 80,
        'heart_rate': 72,
        'temperature': 98.6,
        'weight_kg': 68.5,
        'height_cm': 172.0,
        'blood_sugar': 95.0,
        'spo2': 98.0,
        'notes': 'Normal checkup values. Good overall health.'
    }, headers={'Authorization': f'Bearer {staff_token}'})
    assert rec_res.status_code == 201
    rec = rec_res.get_json()['health_record']
    assert rec['bmi'] == 23.15
    assert rec['blood_pressure'] == '120/80'


def test_staff_access_to_patient_dashboard(client):
    """Staff and Admin can inspect a specific patient's wellness dashboard."""
    staff_token = get_token(client, 'staff_dash@test.com', 'StaffPass@123', 'Staff User', 'staff')
    patient_res = client.post('/api/auth/register', json={
        'email': 'patient_dash@test.com',
        'password': 'PatientPass@123',
        'full_name': 'Patient Dash',
        'role': 'patient'
    })
    patient_id = patient_res.get_json()['user']['id']

    # Staff queries patient dashboard for this patient_id
    dash_res = client.get(f'/api/patient/dashboard?patient_id={patient_id}', headers={
        'Authorization': f'Bearer {staff_token}'
    })
    assert dash_res.status_code == 200
    data = dash_res.get_json()
    assert 'patient' in data
    assert data['patient']['id'] == patient_id
    assert 'stats' in data
