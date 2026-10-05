"""
Notification Service — logic for creating, fetching, and updating user notifications.
"""

from ..extensions import db
from ..models.notification import Notification
from ..utils.errors import api_error


class NotificationService:

    @staticmethod
    def add(user_id, title, message, notification_type='general', session_only=True):
        notification = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notification_type
        )
        db.session.add(notification)
        return notification

    @staticmethod
    def create_notification(user_id, title, message, notification_type='general', session_only=False):
        """
        Create a new notification for a user.
        """
        notification = NotificationService.add(user_id, title, message, notification_type)
        if session_only:
            return notification.to_dict(), None
            
        try:
            db.session.commit()
            return notification.to_dict(), None
        except Exception as e:
            db.session.rollback()
            return None, api_error('DATABASE_ERROR', f'Failed to create notification: {str(e)}', http_status=500)

    @staticmethod
    def get_user_notifications(user_id, limit=20, unread_only=False):
        """
        Get all notifications for a user, sorted newest first, along with unread count.
        """
        query = Notification.query.filter_by(user_id=user_id)
        
        if unread_only:
            query = query.filter_by(is_read=False)
            
        notifications = (
            query
            .order_by(Notification.created_at.desc())
            .limit(limit)
            .all()
        )
        
        # If unread_only is False, we can do a count query for unread. If True, it's the count of the query without limit
        unread_count = (
            Notification.query
            .filter_by(user_id=user_id, is_read=False)
            .count()
        )

        return {
            'notifications': [n.to_dict() for n in notifications],
            'unread_count': unread_count
        }, None

    @staticmethod
    def mark_as_read(notification_id, user_id):
        """
        Mark a single notification as read if owned by user.
        """
        notification = db.session.get(Notification, notification_id)
        if not notification:
            return None, api_error('NOT_FOUND', f'Notification with ID {notification_id} not found', http_status=404)

        if notification.user_id != user_id:
            return None, api_error('FORBIDDEN', 'Access denied to this notification', http_status=403)

        notification.is_read = True
        try:
            db.session.commit()
            return notification.to_dict(), None
        except Exception as e:
            db.session.rollback()
            return None, api_error('DATABASE_ERROR', f'Failed to update notification: {str(e)}', http_status=500)

    @staticmethod
    def mark_all_read(user_id):
        """
        Mark all unread notifications for a user as read.
        """
        unread_notifications = (
            Notification.query
            .filter_by(user_id=user_id, is_read=False)
            .all()
        )
        count = len(unread_notifications)
        for n in unread_notifications:
            n.is_read = True

        try:
            db.session.commit()
            return {'updated_count': count, 'message': f'Marked {count} notifications as read'}, None
        except Exception as e:
            db.session.rollback()
            return None, api_error('DATABASE_ERROR', f'Failed to update notifications: {str(e)}', http_status=500)
