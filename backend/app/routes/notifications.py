
"""
Notification routes handlers.
"""

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.notification_service import NotificationService

notifications_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')


@notifications_bp.route('', methods=['GET'])
@jwt_required()
def get_notifications():
    """GET /api/notifications — List notifications and unread count for current user."""
    user_id = int(get_jwt_identity())
    from flask import request
    limit = int(request.args.get('limit', 20))
    unread_only = request.args.get('unread_only') == 'true'
    
    data, error = NotificationService.get_user_notifications(user_id, limit, unread_only)
    if error:
        return error
    return jsonify(data), 200


@notifications_bp.route('/unread-count', methods=['GET'])
@jwt_required()
def get_unread_count():
    """GET /api/notifications/unread-count — Get unread notifications count."""
    user_id = int(get_jwt_identity())
    from ..models.notification import Notification
    count = Notification.query.filter_by(user_id=user_id, is_read=False).count()
    return jsonify({'unread_count': count}), 200


@notifications_bp.route('/<int:notification_id>/read', methods=['PATCH'])
@jwt_required()
def mark_read(notification_id):
    """PATCH /api/notifications/:id/read — Mark notification as read."""
    user_id = int(get_jwt_identity())
    data, error = NotificationService.mark_as_read(notification_id, user_id)
    if error:
        return error
    return jsonify(data), 200


@notifications_bp.route('/read-all', methods=['PATCH'])
@jwt_required()
def mark_all_read():
    """PATCH /api/notifications/read-all — Mark all notifications as read for current user."""
    user_id = int(get_jwt_identity())
    data, error = NotificationService.mark_all_read(user_id)
    if error:
        return error
    return jsonify(data), 200
