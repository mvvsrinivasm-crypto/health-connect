"""
Booking & Token management routes.

Endpoints:
  GET  /api/bookings/my-token    (Patient active token)
  POST /api/bookings/:id/cancel  (Patient booking cancellation)
"""

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from ..services.booking_service import BookingService
from ..utils.decorators import role_required

bookings_bp = Blueprint('bookings', __name__, url_prefix='/api/bookings')


@bookings_bp.route('/my-token', methods=['GET'])
@role_required('patient')
def get_my_token():
    """GET /api/bookings/my-token — Patient views active token."""
    patient_id = int(get_jwt_identity())
    active_booking, history, error = BookingService.get_patient_active_token(patient_id)
    if error:
        return error
    return jsonify({'booking': active_booking, 'history': history}), 200


@bookings_bp.route('/<int:booking_id>/cancel', methods=['POST'])
@role_required('patient')
def cancel_booking(booking_id):
    """POST /api/bookings/:id/cancel — Cancel active booking."""
    patient_id = int(get_jwt_identity())
    booking, error = BookingService.cancel_booking(patient_id, booking_id)
    if error:
        return error
    return jsonify({'booking': booking, 'message': 'Booking cancelled successfully'}), 200
