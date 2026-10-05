"""
Phase 3 Acceptance Tests — Live Queue Management.

Tests cover:
  AC-3.1  GET /api/queue/:id returns valid snapshot
  AC-3.2  GET /api/queue/:id/my-position returns patient position
  AC-3.3  POST /api/queue/:id/next calls next waiting token
  AC-3.4  Auto-advance called→in_progress then 409 when in_progress
  AC-3.5  POST /api/queue/:id/done/:token_id marks token done
  AC-3.6  POST /api/queue/:id/skip/:token_id skips a token
  AC-3.7  POST /api/queue/:id/requeue/:token_id re-queues skipped token
  AC-3.8  POST /api/queue/:id/reset resets queue (admin only)
  AC-3.9  Non-staff cannot access staff queue endpoints
  AC-3.10 ETA calculation: waiting_count × avg_consultation_time
  AC-3.11 404 on invalid event
"""

import pytest

from app.extensions import db
from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking
from app.models.token import Token


# ── Helpers ────────────────────────────────────────────────────────────────


def _register_login(client, app, email, password, role='patient', name='Test User'):
    """Create a user (if not exists) and return a JWT access token."""
    with app.app_context():
        if not User.query.filter_by(email=email).first():
            u = User(email=email, full_name=name, role=role)
            u.set_password(password)
            db.session.add(u)
            db.session.commit()
    res = client.post('/api/auth/login', json={'email': email, 'password': password})
    assert res.status_code == 200, f"Login failed for {email}: {res.json}"
    return res.json['access_token']


def _make_event(client, admin_token):
    """Create and open a test event, return its id."""
    payload = {
        'title': 'Queue Test Camp',
        'description': 'Phase 3 acceptance test event',
        'venue': 'Test Venue Hall',
        'date': '2030-06-01',
        'start_time': '09:00',
        'end_time': '17:00',
        'capacity': 50,
        'avg_consultation_time': 10,
        'event_type': 'Health Camp',
    }
    res = client.post('/api/events', json=payload,
                      headers={'Authorization': f'Bearer {admin_token}'})
    assert res.status_code == 201, f"Create event failed: {res.json}"
    event_id = res.json['event']['id']

    res2 = client.patch(f'/api/events/{event_id}/status', json={'status': 'open'},
                        headers={'Authorization': f'Bearer {admin_token}'})
    assert res2.status_code == 200
    return event_id


def _book(client, jwt_token, event_id):
    """Book an event slot and return the booking dict."""
    res = client.post(f'/api/events/{event_id}/book',
                      headers={'Authorization': f'Bearer {jwt_token}'})
    assert res.status_code == 201, f"Booking failed: {res.json}"
    return res.json['booking']


# ── Shared state: populated once per module run ────────────────────────────

_STATE = {}


@pytest.fixture(scope='module', autouse=True)
def setup_queue_data(app, session_client):
    """
    Module-level setup: register users, create event, book 3 patients.
    Uses session_client so committed data persists across all tests in the module.
    """
    with app.app_context():
        admin_tok = _register_login(session_client, app, 'q3_admin@hc.test', 'Admin@1234', 'admin', 'Q Admin')
        staff_tok = _register_login(session_client, app, 'q3_staff@hc.test', 'Staff@1234', 'staff', 'Q Staff')
        p1_tok    = _register_login(session_client, app, 'q3_p1@hc.test', 'Pat@1234', 'patient', 'Patient One')
        p2_tok    = _register_login(session_client, app, 'q3_p2@hc.test', 'Pat@1234', 'patient', 'Patient Two')
        p3_tok    = _register_login(session_client, app, 'q3_p3@hc.test', 'Pat@1234', 'patient', 'Patient Three')

        event_id = _make_event(session_client, admin_tok)
        b1 = _book(session_client, p1_tok, event_id)
        b2 = _book(session_client, p2_tok, event_id)
        b3 = _book(session_client, p3_tok, event_id)

        _STATE.update({
            'admin': admin_tok, 'staff': staff_tok,
            'p1': p1_tok, 'p2': p2_tok, 'p3': p3_tok,
            'event_id': event_id,
            'tok1_id': b1['token']['id'],
            'tok2_id': b2['token']['id'],
            'tok3_id': b3['token']['id'],
        })

    yield


# ── AC-3.1: Public queue snapshot ─────────────────────────────────────────


def test_ac31_get_queue_no_auth(session_client):
    """AC-3.1: Public endpoint — no auth required."""
    event_id = _STATE['event_id']
    res = session_client.get(f'/api/queue/{event_id}')
    assert res.status_code == 200
    data = res.json
    assert 'event' in data and 'queue' in data
    q = data['queue']
    assert q['counts']['waiting'] == 3
    assert q['counts']['total'] == 3
    assert q['currently_serving'] is None


# ── AC-3.2: Patient queue position ────────────────────────────────────────


def test_ac32_patient_queue_position(session_client):
    """AC-3.2: Patient sees position=2, tokens_ahead=1, eta=10 min."""
    event_id = _STATE['event_id']
    res = session_client.get(f'/api/queue/{event_id}/my-position',
                     headers={'Authorization': f'Bearer {_STATE["p2"]}'})
    assert res.status_code == 200
    data = res.json
    assert data['position'] == 2
    assert data['tokens_ahead'] == 1
    assert data['eta_minutes'] == 10   # 1 ahead × 10min avg


# ── AC-3.10 (pre-call): ETA calculation with all waiting ──────────────────


def test_ac310_eta_all_waiting(session_client):
    """AC-3.10: ETA = waiting_count × avg_consultation_time (3 × 10 = 30)."""
    event_id = _STATE['event_id']
    res = session_client.get(f'/api/queue/{event_id}')
    assert res.status_code == 200
    data = res.json
    waiting = data['queue']['counts']['waiting']
    avg_t = data['event']['avg_consultation_time']
    assert data['queue']['eta_minutes'] == waiting * avg_t


# ── AC-3.9: RBAC enforcement (test before modifying state) ────────────────


def test_ac39_patient_cannot_call_next(session_client):
    """AC-3.9: Patient gets 403 on call-next."""
    event_id = _STATE['event_id']
    res = session_client.post(f'/api/queue/{event_id}/next',
                      headers={'Authorization': f'Bearer {_STATE["p1"]}'})
    assert res.status_code == 403


def test_ac39_no_auth_cannot_call_next(session_client):
    """AC-3.9: Unauthenticated gets 401 on call-next."""
    event_id = _STATE['event_id']
    res = session_client.post(f'/api/queue/{event_id}/next')
    assert res.status_code == 401


def test_ac39_staff_cannot_reset(session_client):
    """AC-3.9: Staff cannot reset queue (admin-only)."""
    event_id = _STATE['event_id']
    res = session_client.post(f'/api/queue/{event_id}/reset',
                      headers={'Authorization': f'Bearer {_STATE["staff"]}'})
    assert res.status_code == 403


# ── AC-3.3: Staff calls next token ────────────────────────────────────────


def test_ac33_call_next_token(session_client):
    """AC-3.3: Staff calls next → token 1 becomes 'called'."""
    event_id = _STATE['event_id']
    res = session_client.post(f'/api/queue/{event_id}/next',
                      headers={'Authorization': f'Bearer {_STATE["staff"]}'})
    assert res.status_code == 200
    data = res.json
    current = data['queue']['currently_serving']
    assert current is not None
    assert current['status'] == 'called'
    assert current['sequence_number'] == 1
    assert data['queue']['counts']['waiting'] == 2
    assert data['queue']['counts']['called'] == 1


# ── AC-3.4: Auto-advance called→in_progress, then 409 ────────────────────


def test_ac34_auto_advance_and_block(session_client):
    """
    AC-3.4: Second call_next auto-advances token1 → in_progress, calls token2.
    Third call_next while in_progress returns 409.
    """
    event_id = _STATE['event_id']
    staff_hdr = {'Authorization': f'Bearer {_STATE["staff"]}'}

    # Second call: token1→in_progress, token2→called
    res = session_client.post(f'/api/queue/{event_id}/next', headers=staff_hdr)
    assert res.status_code == 200
    q = res.json['queue']
    assert q['counts']['in_progress'] == 1
    assert q['counts']['called'] == 1

    # Third call: blocked because token1 is in_progress
    res2 = session_client.post(f'/api/queue/{event_id}/next', headers=staff_hdr)
    assert res2.status_code == 409
    assert res2.json['error']['code'] == 'TOKEN_IN_PROGRESS'


# ── AC-3.5: Mark done ─────────────────────────────────────────────────────


def test_ac35_mark_token_done(session_client):
    """AC-3.5: Staff marks in_progress token as done."""
    event_id = _STATE['event_id']
    tok1_id  = _STATE['tok1_id']
    res = session_client.post(f'/api/queue/{event_id}/done/{tok1_id}',
                      headers={'Authorization': f'Bearer {_STATE["staff"]}'})
    assert res.status_code == 200
    assert res.json['queue']['counts']['done'] == 1


# ── AC-3.6: Skip token ────────────────────────────────────────────────────


def test_ac36_skip_token(session_client):
    """AC-3.6: Staff skips a waiting/called token (token3)."""
    event_id = _STATE['event_id']
    tok3_id  = _STATE['tok3_id']
    res = session_client.post(f'/api/queue/{event_id}/skip/{tok3_id}',
                      headers={'Authorization': f'Bearer {_STATE["staff"]}'})
    assert res.status_code == 200
    assert res.json['queue']['counts']['skipped'] == 1


# ── AC-3.7: Re-queue skipped token ────────────────────────────────────────


def test_ac37_requeue_token(session_client):
    """AC-3.7: Skipped token can be re-queued back to waiting."""
    event_id = _STATE['event_id']
    tok3_id  = _STATE['tok3_id']
    res = session_client.post(f'/api/queue/{event_id}/requeue/{tok3_id}',
                      headers={'Authorization': f'Bearer {_STATE["staff"]}'})
    assert res.status_code == 200
    tok3_state = next(t for t in res.json['queue']['tokens'] if t['id'] == tok3_id)
    assert tok3_state['status'] == 'waiting'


# ── AC-3.8: Admin resets queue ────────────────────────────────────────────


def test_ac38_reset_queue(session_client):
    """AC-3.8: Admin resets all non-cancelled tokens to waiting."""
    event_id = _STATE['event_id']
    res = session_client.post(f'/api/queue/{event_id}/reset',
                      headers={'Authorization': f'Bearer {_STATE["admin"]}'})
    assert res.status_code == 200
    assert 'reset_count' in res.json
    assert res.json['reset_count'] >= 1


# ── AC-3.11: 404 on invalid event ─────────────────────────────────────────


def test_ac311_invalid_event_404(session_client):
    """AC-3.11: Returns 404 for non-existent event."""
    res = session_client.get('/api/queue/99999')
    assert res.status_code == 404
