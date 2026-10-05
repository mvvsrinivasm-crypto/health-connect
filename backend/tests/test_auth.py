"""
Tests for authentication & authorization endpoints.
"""

import pytest
from app.models.user import User


def test_register_patient_success(client):
    """Registering a new patient returns 201 and JWT token."""
    response = client.post('/api/auth/register', json={
        'email': 'newpatient@example.com',
        'password': 'Password@123',
        'full_name': 'New Patient',
        'phone': '+919999988888'
    })
    assert response.status_code == 201
    data = response.get_json()
    assert 'access_token' in data
    assert data['user']['email'] == 'newpatient@example.com'
    assert data['user']['role'] == 'patient'


def test_register_duplicate_email(client):
    """Registering with an existing email returns 409 Conflict."""
    payload = {
        'email': 'duplicate@example.com',
        'password': 'Password@123',
        'full_name': 'Duplicate User'
    }
    res1 = client.post('/api/auth/register', json=payload)
    assert res1.status_code == 201

    res2 = client.post('/api/auth/register', json=payload)
    assert res2.status_code == 409
    assert res2.get_json()['error']['code'] == 'EMAIL_EXISTS'


def test_login_success(client):
    """Logging in with correct credentials returns 200 and access_token."""
    client.post('/api/auth/register', json={
        'email': 'loginuser@example.com',
        'password': 'Password@123',
        'full_name': 'Login User'
    })

    login_res = client.post('/api/auth/login', json={
        'email': 'loginuser@example.com',
        'password': 'Password@123'
    })
    assert login_res.status_code == 200
    data = login_res.get_json()
    assert 'access_token' in data
    assert data['user']['email'] == 'loginuser@example.com'


def test_login_invalid_password(client):
    """Logging in with wrong password returns 401 Unauthorized."""
    client.post('/api/auth/register', json={
        'email': 'wrongpass@example.com',
        'password': 'Password@123',
        'full_name': 'Wrong Pass User'
    })

    res = client.post('/api/auth/login', json={
        'email': 'wrongpass@example.com',
        'password': 'WrongPassword'
    })
    assert res.status_code == 401
    assert res.get_json()['error']['code'] == 'INVALID_CREDENTIALS'


def test_get_me_authenticated(client):
    """GET /api/auth/me with valid Bearer token returns current user data."""
    reg_res = client.post('/api/auth/register', json={
        'email': 'meuser@example.com',
        'password': 'Password@123',
        'full_name': 'Me User'
    })
    token = reg_res.get_json()['access_token']

    me_res = client.get('/api/auth/me', headers={
        'Authorization': f'Bearer {token}'
    })
    assert me_res.status_code == 200
    assert me_res.get_json()['user']['email'] == 'meuser@example.com'


def test_get_me_unauthorized(client):
    """GET /api/auth/me without Bearer token returns 401 Unauthorized."""
    res = client.get('/api/auth/me')
    assert res.status_code == 401
    assert res.get_json()['error']['code'] == 'UNAUTHORIZED'
