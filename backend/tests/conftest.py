"""
Pytest configuration and shared fixtures.

Provides a test Flask app, database session, and test client
that all test modules can use.
"""

import pytest

from app import create_app
from app.extensions import db as _db


@pytest.fixture(scope='session')
def app():
    """Create a Flask application configured for testing."""
    app = create_app('testing')
    return app


@pytest.fixture(scope='session')
def _database(app):
    """Create all tables at the start of the test session, drop at the end."""
    with app.app_context():
        db_url = str(_db.engine.url).lower()
        if 'postgres' in db_url and 'test' not in db_url:
            raise ValueError("Safety abort: Postgres TEST_DATABASE_URL must contain 'test' to prevent accidental drop_all()")
        
        _db.create_all()
        yield _db
        _db.drop_all()


@pytest.fixture(autouse=True)
def db_session(app, _database):
    """
    Wrap each test in a transaction that rolls back after the test.
    This keeps tests isolated without needing to recreate tables each time.
    """
    with app.app_context():
        connection = _database.engine.connect()
        transaction = connection.begin()

        session = _database.session
        yield session

        transaction.rollback()
        connection.close()


@pytest.fixture
def client(app):
    """Function-scoped test client (most tests)."""
    return app.test_client()


@pytest.fixture(scope='session')
def session_client(app, _database):
    """
    Session-scoped test client for stateful, sequential test modules
    (e.g., queue tests) that need committed data to persist across tests.
    The _database dependency ensures tables exist before the client is used.
    """
    with app.app_context():
        _db.create_all()
    return app.test_client()
