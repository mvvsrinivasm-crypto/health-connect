"""
Authentication routes.

Endpoints:
  POST /api/auth/register
  POST /api/auth/login
  POST /api/auth/logout
  GET  /api/auth/me
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from marshmallow import ValidationError

from ..schemas.user import RegisterSchema, LoginSchema
from ..services.auth_service import AuthService
from ..utils.errors import validation_error, api_error

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

register_schema = RegisterSchema()
login_schema = LoginSchema()


@auth_bp.route('/register', methods=['POST'])
def register():
    """
    POST /api/auth/register
    Register a new user account.
    """
    json_data = request.get_json()
    if not json_data:
        return api_error('BAD_REQUEST', 'Request body must be JSON', http_status=400)

    try:
        data = register_schema.load(json_data)
    except ValidationError as err:
        return validation_error('Validation failed', err.messages)

    result, error = AuthService.register_user(data)
    if error:
        return error

    return jsonify(result), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    """
    POST /api/auth/login
    Authenticate user and return JWT access token.
    """
    json_data = request.get_json()
    if not json_data:
        return api_error('BAD_REQUEST', 'Request body must be JSON', http_status=400)

    try:
        data = login_schema.load(json_data)
    except ValidationError as err:
        return validation_error('Validation failed', err.messages)

    result, error = AuthService.login_user(data['email'], data['password'])
    if error:
        return error

    return jsonify(result), 200


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """
    POST /api/auth/logout
    Client-side token disposal confirmation.
    """
    return jsonify({'message': 'Logged out successfully'}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """
    GET /api/auth/me
    Get currently authenticated user details.
    """
    claims = get_jwt()
    current_user_id = int(claims['sub'])
    role = claims.get('role')
    
    # We can check cache to see if active, though role_required does this. 
    # For /me, return the claims data if we don't want a DB hit.
    user_dict = {
        'id': current_user_id,
        'email': claims.get('email'),
        'role': role,
        'approval_status': claims.get('approval_status'),
        'full_name': claims.get('full_name')
    }
    return jsonify({'user': user_dict}), 200
