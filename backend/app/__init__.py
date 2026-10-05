"""
HealthConnect — Flask application factory.

This module creates and configures the Flask application using the
factory pattern. All extensions, blueprints, error handlers, and
CLI commands are registered here.
"""

import logging
import os

from flask import Flask, jsonify

from .config import config_by_name
from .extensions import db, migrate, jwt, cors, limiter


def create_app(config_name=None):
    """
    Create and configure the Flask application.

    Args:
        config_name: One of 'development', 'testing', 'production'.
                     Defaults to FLASK_ENV environment variable or 'development'.

    Returns:
        Configured Flask application instance.
    """
    if config_name is None:
        config_name = os.environ.get('APP_ENV', os.environ.get('FLASK_ENV', 'development'))

    app = Flask(__name__)
    config_target = config_by_name[config_name]
    config_obj = config_target() if isinstance(config_target, type) else config_target
    app.config.from_object(config_obj)

    # ---------------------
    # Configure logging
    # ---------------------
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
    )
    app.logger.info(f'HealthConnect starting in {config_name} mode')

    # ---------------------
    # Initialize extensions
    # ---------------------
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config['CORS_ORIGINS']}}, supports_credentials=True)
    limiter.init_app(app)

    # ---------------------
    # Register blueprints
    # ---------------------
    from .routes.health import health_bp
    from .routes.auth import auth_bp
    from .routes.events import events_bp
    from .routes.bookings import bookings_bp
    from .routes.queue import queue_bp
    from .routes.health_records import health_records_bp
    from .routes.nutrition import nutrition_bp
    from .routes.notifications import notifications_bp
    from .routes.patient_dashboard import patient_dashboard_bp
    from .routes.admin import admin_bp
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(events_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(queue_bp)
    app.register_blueprint(health_records_bp)
    app.register_blueprint(nutrition_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(patient_dashboard_bp)
    app.register_blueprint(admin_bp)


    # ---------------------
    # Global CORS Handlers
    # ---------------------
    @app.before_request
    def handle_options_preflight():
        from flask import request
        if request.method == 'OPTIONS':
            return app.make_default_options_response()

    @app.after_request
    def add_cors_headers(response):
        from flask import request
        origin = request.headers.get('Origin')
        if origin:
            response.headers['Access-Control-Allow-Origin'] = origin
            response.headers['Access-Control-Allow-Credentials'] = 'true'
            response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Requested-With, Accept'
            response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
        return response

    # ---------------------
    # Register CLI commands
    # ---------------------
    from .cli import seed_db_command
    app.cli.add_command(seed_db_command)

    # ---------------------
    # Global error handlers
    # ---------------------
    register_error_handlers(app)

    # ---------------------
    # JWT error handlers
    # ---------------------
    register_jwt_handlers(jwt)

    # ---------------------
    # Profiling setup
    # ---------------------
    from .utils.profiling import setup_profiling
    setup_profiling(app)

    # ---------------------
    # Database keepalive
    # ---------------------
    from .utils.db_utils import start_keepalive_thread
    start_keepalive_thread(app)

    # ---------------------
    # Auto DB Init & Seed
    # ---------------------
    if not app.config.get('TESTING'):
        with app.app_context():
            try:
                db.create_all()
                from .models.user import User
                if User.query.first() is None:
                    app.logger.info("Empty database detected. Auto-seeding initial demo accounts...")
                    from .cli import run_seed
                    run_seed(quiet=True)
            except Exception as e:
                app.logger.warning(f"Auto DB setup skipped: {e}")

    return app


def register_error_handlers(app):
    """Register global HTTP error handlers that return consistent JSON."""

    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({
            'error': {
                'code': 'BAD_REQUEST',
                'message': str(e.description) if hasattr(e, 'description') else 'Bad request',
                'details': {}
            }
        }), 400

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({
            'error': {
                'code': 'NOT_FOUND',
                'message': 'The requested resource was not found',
                'details': {}
            }
        }), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({
            'error': {
                'code': 'METHOD_NOT_ALLOWED',
                'message': 'This HTTP method is not allowed for this endpoint',
                'details': {}
            }
        }), 405

    @app.errorhandler(422)
    def unprocessable(e):
        return jsonify({
            'error': {
                'code': 'VALIDATION_ERROR',
                'message': str(e.description) if hasattr(e, 'description') else 'Validation error',
                'details': {}
            }
        }), 422

    @app.errorhandler(429)
    def rate_limited(e):
        return jsonify({
            'error': {
                'code': 'RATE_LIMITED',
                'message': 'Too many requests. Please try again later.',
                'details': {}
            }
        }), 429

    @app.errorhandler(500)
    def internal_error(e):
        app.logger.error(f'Internal server error: {e}')
        return jsonify({
            'error': {
                'code': 'INTERNAL_ERROR',
                'message': 'An unexpected error occurred. Please try again later.',
                'details': {}
            }
        }), 500


def register_jwt_handlers(jwt_manager):
    """Register JWT-specific error handlers for consistent JSON responses."""

    @jwt_manager.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'error': {
                'code': 'TOKEN_EXPIRED',
                'message': 'Your session has expired. Please log in again.',
                'details': {}
            }
        }), 401

    @jwt_manager.invalid_token_loader
    def invalid_token_callback(error_string):
        return jsonify({
            'error': {
                'code': 'INVALID_TOKEN',
                'message': 'Invalid authentication token.',
                'details': {}
            }
        }), 401

    @jwt_manager.unauthorized_loader
    def missing_token_callback(error_string):
        return jsonify({
            'error': {
                'code': 'UNAUTHORIZED',
                'message': 'Authentication required. Please log in.',
                'details': {}
            }
        }), 401

    @jwt_manager.revoked_token_loader
    def revoked_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'error': {
                'code': 'TOKEN_REVOKED',
                'message': 'This token has been revoked. Please log in again.',
                'details': {}
            }
        }), 401
