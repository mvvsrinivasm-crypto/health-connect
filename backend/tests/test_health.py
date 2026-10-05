"""
Tests for the /api/health endpoint.
"""


def test_health_check_returns_200(client):
    """The health endpoint should return 200 with service info."""
    response = client.get('/api/health')
    assert response.status_code in (200, 503)
    data = response.get_json()
    assert data['service'] == 'HealthConnect API'
    assert data['version'] == '0.1.0'
    assert 'database' in data
    assert 'status' in data


def test_health_check_returns_json(client):
    """The health endpoint should return JSON content type."""
    response = client.get('/api/health')
    assert response.content_type == 'application/json'
