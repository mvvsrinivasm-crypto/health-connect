"""
Authorization decorators.

Enforces role-based access control (RBAC) and patient ownership rules.
"""

from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request, get_jwt
from ..extensions import db
from ..models.user import User
from .errors import api_error


def role_required(*roles):
    """
    Decorator to restrict route access to specified roles.

    Usage:
        @app.route('/admin/dashboard')
        @jwt_required()
        @role_required('admin')
        def admin_dashboard():
            ...
    """
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            current_user_id = int(claims['sub'])
            role = claims.get('role')
            
            # Use TTL cache for active status (30s revocation window)
            from .cache import user_active_cache
            is_active = user_active_cache.get(current_user_id)
            if is_active is None:
                # Cache miss
                user = db.session.get(User, current_user_id)
                is_active = user.is_active if user else False
                user_active_cache.set(current_user_id, is_active, 30)
                
            if not is_active:
                return api_error('UNAUTHORIZED', 'User account is inactive or not found', http_status=401)

            if role not in roles:
                return api_error('FORBIDDEN', f'Access denied. Required role: {", ".join(roles)}', http_status=403)

            # We don't set g.current_user to the DB object anymore to save a query.
            # Create a dummy object or just set dict
            from flask import g
            # Providing an object-like wrapper for g.current_user compatibility
            class CurrentUser:
                def __init__(self, uid, r):
                    self.id = uid
                    self.role = r
            g.current_user = CurrentUser(current_user_id, role)
            
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def check_patient_ownership(patient_id):
    """
    Verify that the current logged-in patient matches the requested patient_id,
    or is a staff/admin user.
    """
    verify_jwt_in_request()
    claims = get_jwt()
    current_user_id = int(claims['sub'])
    role = claims.get('role')

    from .cache import user_active_cache
    is_active = user_active_cache.get(current_user_id)
    if is_active is None:
        user = db.session.get(User, current_user_id)
        is_active = user.is_active if user else False
        user_active_cache.set(current_user_id, is_active, 30)

    if not is_active:
        return False, api_error('UNAUTHORIZED', 'User account is inactive or not found', http_status=401)

    class CurrentUser:
        def __init__(self, uid, r):
            self.id = uid
            self.role = r
            
    user_obj = CurrentUser(current_user_id, role)

    if role in ['admin', 'staff']:
        return True, user_obj

    if str(current_user_id) != str(patient_id):
        return False, api_error('FORBIDDEN', 'Access denied to another patient\'s health records', http_status=403)

    return True, user_obj
