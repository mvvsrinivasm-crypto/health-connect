"""
Standardized error response helpers.

All API errors follow the format specified in the project spec:
{
    "error": {
        "code": "ERROR_CODE",
        "message": "Human readable message",
        "details": {}
    }
}
"""

from flask import jsonify


def api_error(code, message, details=None, http_status=400):
    """
    Create a standardized JSON error response.

    Args:
        code: Machine-readable error code (e.g., 'VALIDATION_ERROR').
        message: Human-readable error message.
        details: Optional dict with additional error context.
        http_status: HTTP status code (default 400).

    Returns:
        Tuple of (response, status_code) suitable for returning from a route.
    """
    response = {
        'error': {
            'code': code,
            'message': message,
            'details': details or {}
        }
    }
    return jsonify(response), http_status


def validation_error(message, field_errors=None):
    """
    Create a 422 validation error response.

    Args:
        message: Overall validation error message.
        field_errors: Optional dict mapping field names to error strings.

    Returns:
        Tuple of (response, 422).
    """
    return api_error(
        code='VALIDATION_ERROR',
        message=message,
        details={'fields': field_errors or {}},
        http_status=422
    )
