"""
HealthConnect — Application entry point.

Usage:
    flask run          (development)
    gunicorn run:app   (production)
"""

import os
from app import create_app

app = create_app()

if __name__ == '__main__':
    is_dev = os.environ.get('APP_ENV', os.environ.get('FLASK_ENV', 'development')) == 'development'
    app.run(debug=is_dev)
