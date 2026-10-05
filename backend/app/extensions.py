"""
Flask extensions — initialized once, imported everywhere.

Extensions are created here without binding to an app instance.
The app factory in __init__.py calls init_app() on each extension.
This avoids circular imports and keeps the architecture clean.
"""

from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["200 per hour"]
)
