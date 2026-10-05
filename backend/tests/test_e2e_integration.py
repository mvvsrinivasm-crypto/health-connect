"""
Phase 9: End-to-End System Integration Test.

Validates the full multi-phase patient journey:
 1. Patient & Admin Registration & Login
 2. Health Camp Event creation by Admin
 3. Public event browsing by Patient
 4. Patient booking & Digital Token generation
 5. Real-time Queue Tracking & ETA
 6. Staff Calling Next Token in Queue
 7. In-App Notifications delivery to Patient
 8. Staff marking consultation Done & entering Health Checkup Vitals
 9. Automatic BMI Calculation & Health Record Storage
10. Automated Personalized Nutrition Recommendations matching Vitals profile
11. Patient & Staff inspecting Patient Dashboard summary
"""

from datetime import date, timedelta


def test_full_e2e_patient_healthcare_journey(client):
    """Full end-to-end integration scenario across all 8 feature modules."""

    # Step 1: Admin & Staff & Patient Accounts
    admin_reg = client.post('/api/auth/register', json={
        'email': 'e2e_admin@healthconnect.org',
        'password': 'AdminPassword@123',
        'full_name': 'E2E System Admin',
        'role': 'admin'
    })
    assert admin_reg.status_code == 201
    admin_token = admin_reg.get_json()['access_token']

    staff_reg = client.post('/api/auth/register', json={
        'email': 'e2e_staff@healthconnect.org',
        'password': 'StaffPassword@123',
        'full_name': 'Dr. E2E Staff',
        'role': 'staff'
    })
    assert staff_reg.status_code == 201
    staff_token = staff_reg.get_json()['access_token']

    patient_reg = client.post('/api/auth/register', json={
        'email': 'e2e_patient@healthconnect.org',
        'password': 'PatientPassword@123',
        'full_name': 'Ramesh Kumar',
        'phone': '9876543210',
        'role': 'patient'
    })
    assert patient_reg.status_code == 201
    patient_token = patient_reg.get_json()['access_token']

    # Step 2: Admin creates a Health Camp Event
    event_date = (date.today() + timedelta(days=3)).strftime('%Y-%m-%d')
    create_evt_res = client.post('/api/events', json={
        'title': 'E2E Integrated Wellness Screening Camp',
        'description': 'Full screening camp for vitals, BMI, and personalized nutrition guidance.',
        'venue': 'Community Hall A',
        'date': event_date,
        'start_time': '09:00',
        'end_time': '13:00',
        'capacity': 25,
        'status': 'open'
    }, headers={'Authorization': f'Bearer {admin_token}'})
    assert create_evt_res.status_code == 201
    event_id = create_evt_res.get_json()['event']['id']

    # Step 3: Patient lists open events & views event detail
    list_evt_res = client.get('/api/events?status=open')
    assert list_evt_res.status_code == 200
    events = list_evt_res.get_json()['events']
    assert any(e['id'] == event_id for e in events)

    get_evt_res = client.get(f'/api/events/{event_id}')
    assert get_evt_res.status_code == 200
    assert get_evt_res.get_json()['event']['capacity'] == 25

    # Step 4: Patient books a spot -> Token generated
    book_res = client.post(f'/api/events/{event_id}/book', headers={
        'Authorization': f'Bearer {patient_token}'
    })
    assert book_res.status_code == 201
    booking = book_res.get_json()['booking']
    token_id = booking['token']['id']
    token_number = booking['token']['token_number']
    assert token_number.startswith('HC-')

    # Step 5: Patient checks queue position & ETA
    pos_res = client.get(f'/api/queue/{event_id}/my-position', headers={
        'Authorization': f'Bearer {patient_token}'
    })
    assert pos_res.status_code == 200
    pos_data = pos_res.get_json()
    assert pos_data['position'] == 1
    assert pos_data['token']['status'] == 'waiting'

    # Step 6: Staff calls Next Token in queue
    call_next_res = client.post(f'/api/queue/{event_id}/next', headers={
        'Authorization': f'Bearer {staff_token}'
    })
    assert call_next_res.status_code == 200
    queue_state = call_next_res.get_json()['queue']
    assert queue_state['currently_serving']['id'] == token_id

    # Step 7: Patient receives in-app notification about token call
    notif_res = client.get('/api/notifications', headers={
        'Authorization': f'Bearer {patient_token}'
    })
    assert notif_res.status_code == 200
    notifications = notif_res.get_json()['notifications']
    assert len(notifications) >= 1

    # Step 8: Staff marks consultation Done
    done_res = client.post(f'/api/queue/{event_id}/done/{token_id}', headers={
        'Authorization': f'Bearer {staff_token}'
    })
    assert done_res.status_code == 200

    # Step 9: Staff records Patient Vitals & Health Checkup Record
    vitals_res = client.post('/api/health-records', json={
        'token_id': token_id,
        'blood_pressure_systolic': 135,
        'blood_pressure_diastolic': 85,
        'heart_rate': 78,
        'temperature': 98.4,
        'weight_kg': 75.0,
        'height_cm': 170.0,
        'blood_sugar': 110.0,
        'spo2': 97.0,
        'notes': 'Pre-hypertension observed. Advised low-sodium diet and daily walking.'
    }, headers={'Authorization': f'Bearer {staff_token}'})
    assert vitals_res.status_code == 201
    hr = vitals_res.get_json()['health_record']
    assert hr['blood_pressure'] == '135/85'
    assert hr['bmi'] == 25.95  # 75 / (1.7 * 1.7) = 25.95

    # Step 10: Patient checks Personalized Nutrition Recommendations
    nutr_res = client.get('/api/nutrition/recommendations', headers={
        'Authorization': f'Bearer {patient_token}'
    })
    assert nutr_res.status_code == 200
    nutr_data = nutr_res.get_json()
    assert nutr_data['has_records'] is True
    assert len(nutr_data['recommended_foods']) > 0

    # Step 11: Patient views Dashboard Overview
    dash_res = client.get('/api/patient/dashboard', headers={
        'Authorization': f'Bearer {patient_token}'
    })
    assert dash_res.status_code == 200
    dash_data = dash_res.get_json()
    assert dash_data['patient']['full_name'] == 'Ramesh Kumar'
    assert dash_data['latest_vitals']['blood_pressure'] == '135/85'
    assert dash_data['stats']['total_bookings'] == 1
