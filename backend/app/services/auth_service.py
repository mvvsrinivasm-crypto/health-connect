"""
Authentication service.

Contains business logic for user registration, authentication, JWT token generation,
and current user profile retrieval.
"""

from flask_jwt_extended import create_access_token
from ..extensions import db
from ..models.user import User
from ..utils.errors import api_error


class AuthService:
    @staticmethod
    def register_user(data):
        """
        Register a new user account.

        Args:
            data (dict): Validated user registration data.

        Returns:
            Tuple of (user_dict, access_token) or raises error.
        """
        email = data['email'].strip().lower()

        # Check if email is already registered
        if User.query.filter_by(email=email).first():
            return None, api_error('EMAIL_EXISTS', 'An account with this email already exists', http_status=409)

        role = data.get('role', 'patient')
        approval_status = 'pending' if role in ['staff', 'doctor'] else 'approved'

        user = User(
            email=email,
            full_name=data['full_name'].strip(),
            phone=data.get('phone'),
            role=role,
            approval_status=approval_status
        )
        user.set_password(data['password'])

        db.session.add(user)
        db.session.commit()

        # Create JWT access token with identity as user ID string
        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={
                'role': user.role,
                'approval_status': user.approval_status,
                'full_name': user.full_name,
                'email': user.email
            }
        )

        return {
            'user': user.to_dict(),
            'access_token': access_token
        }, None

    @staticmethod
    def login_user(email, password):
        """
        Authenticate user and return JWT token.

        Args:
            email (str): User email.
            password (str): User password.

        Returns:
            Tuple of (auth_dict, error_response).
        """
        email = email.strip().lower()
        user = User.query.filter_by(email=email).first()

        if not user or not user.check_password(password):
            return None, api_error('INVALID_CREDENTIALS', 'Invalid email or password', http_status=401)

        if not user.is_active:
            return None, api_error('ACCOUNT_DISABLED', 'Your account has been deactivated. Please contact support.', http_status=403)

        if user.approval_status == 'pending':
            return None, api_error('ACCOUNT_PENDING', 'Your account is awaiting administrator approval.', http_status=403)
        elif user.approval_status == 'rejected':
            return None, api_error('ACCOUNT_REJECTED', 'Your registration was not approved. Please contact the administrator.', http_status=403)

        access_token = create_access_token(
            identity=str(user.id),
            additional_claims={
                'role': user.role,
                'approval_status': user.approval_status,
                'full_name': user.full_name,
                'email': user.email
            }
        )

        return {
            'user': user.to_dict(),
            'access_token': access_token
        }, None

    @staticmethod
    def get_user_profile(user_id):
        """Get user details by ID."""
        user = db.session.get(User, int(user_id))
        if not user or not user.is_active:
            return None, api_error('NOT_FOUND', 'User not found', http_status=404)
        return user.to_dict(), None
