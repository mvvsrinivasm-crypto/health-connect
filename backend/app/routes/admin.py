"""
Admin routes.

Endpoints:
  GET /api/admin/approvals
  POST /api/admin/approvals/<user_id>/approve
  POST /api/admin/approvals/<user_id>/reject
"""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..extensions import db
from ..models.user import User
from ..utils.errors import api_error

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

from ..utils.decorators import role_required

@admin_bp.route('/approvals', methods=['GET'])
@jwt_required()
@role_required('admin')
def get_pending_approvals():
    users = User.query.filter(User.approval_status == 'pending', User.role.in_(['staff', 'doctor'])).order_by(User.created_at.desc()).all()
    user_dicts = [u.to_dict() for u in users]
    pending_staff = [u for u in user_dicts if u['role'] == 'staff']
    pending_doctors = [u for u in user_dicts if u['role'] == 'doctor']
    return jsonify({
        'approvals': user_dicts,
        'pending_staff': pending_staff,
        'pending_doctors': pending_doctors,
        'total_pending': len(user_dicts)
    }), 200

@admin_bp.route('/approvals/<int:user_id>/approve', methods=['POST'])
@jwt_required()
@role_required('admin')
def approve_user(user_id):
    user = db.session.get(User, user_id)
    if not user or user.role not in ['staff', 'doctor']:
        return api_error('NOT_FOUND', 'User not found or invalid role', http_status=404)
    if user.approval_status != 'pending':
        return api_error('INVALID_STATE', 'User is not pending approval', http_status=400)
    
    user.approval_status = 'approved'
    db.session.commit()
    return jsonify({'message': 'Registration approved successfully', 'user': user.to_dict()}), 200

@admin_bp.route('/approvals/<int:user_id>/reject', methods=['POST'])
@jwt_required()
@role_required('admin')
def reject_user(user_id):
    user = db.session.get(User, user_id)
    if not user or user.role not in ['staff', 'doctor']:
        return api_error('NOT_FOUND', 'User not found or invalid role', http_status=404)
    if user.approval_status != 'pending':
        return api_error('INVALID_STATE', 'User is not pending approval', http_status=400)
    
    user.approval_status = 'rejected'
    db.session.commit()
    return jsonify({'message': 'Registration rejected', 'user': user.to_dict()}), 200

@admin_bp.route('/users', methods=['GET'])
@jwt_required()
@role_required('admin')
def get_all_users():
    """GET /api/admin/users — Retrieve all registered users with optional role, status, and search filters."""
    query = User.query

    role = request.args.get('role')
    if role and role != 'all':
        query = query.filter(User.role == role)

    status = request.args.get('status')
    if status and status != 'all':
        query = query.filter(User.approval_status == status)

    search = request.args.get('search')
    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            db.or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
                User.phone.ilike(search_term)
            )
        )

    users = query.order_by(User.created_at.desc()).all()
    return jsonify({'users': [u.to_dict() for u in users]}), 200

@admin_bp.route('/users/<int:user_id>/toggle-active', methods=['POST'])
@jwt_required()
@role_required('admin')
def toggle_user_active(user_id):
    """POST /api/admin/users/<id>/toggle-active — Activate or deactivate user account."""
    user = db.session.get(User, user_id)
    if not user:
        return api_error('NOT_FOUND', 'User not found', http_status=404)
    
    current_admin_id = get_jwt_identity()
    if int(current_admin_id) == user.id:
        return api_error('FORBIDDEN', 'Cannot deactivate your own admin account', http_status=400)

    user.is_active = not user.is_active
    db.session.commit()
    status_str = 'activated' if user.is_active else 'deactivated'
    return jsonify({'message': f'User account {status_str} successfully', 'user': user.to_dict()}), 200

