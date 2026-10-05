"""
Queue management routes.

Endpoints (public):
  GET  /api/queue/:event_id                 — Live queue snapshot (any user, no auth)
  GET  /api/queue/:event_id/my-position     — Patient's position & ETA (patient auth)

Endpoints (staff + admin):
  POST /api/queue/:event_id/next            — Call the next waiting token
  POST /api/queue/:event_id/done/:token_id  — Mark active token as done
  POST /api/queue/:event_id/skip/:token_id  — Skip a specific token
  POST /api/queue/:event_id/requeue/:token_id — Re-queue a skipped token
  POST /api/queue/:event_id/reset           — Reset all tokens to waiting (admin only)
"""

from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity

from ..services.queue_service import QueueService
from ..utils.decorators import role_required
from ..utils.errors import api_error

queue_bp = Blueprint('queue', __name__, url_prefix='/api/queue')


# -----------------------------------------------------------------------
# Public: live queue snapshot (used by display boards, patients, anyone)
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>', methods=['GET'])
def get_queue(event_id):
    """GET /api/queue/:event_id — Live queue snapshot. No auth required."""
    result, error = QueueService.get_queue_status(event_id)
    if error:
        return error
    return jsonify(result), 200


# -----------------------------------------------------------------------
# Patient: personal queue position & ETA
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>/my-position', methods=['GET'])
@role_required('patient')
def my_position(event_id):
    """GET /api/queue/:event_id/my-position — Patient's position & ETA."""
    patient_id = int(get_jwt_identity())
    result, error = QueueService.get_patient_queue_position(patient_id, event_id)
    if error:
        return error
    return jsonify(result), 200


# -----------------------------------------------------------------------
# Staff: call next waiting token
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>/next', methods=['POST'])
@role_required('staff', 'admin')
def call_next(event_id):
    """POST /api/queue/:event_id/next — Call the next waiting token."""
    staff_id = int(get_jwt_identity())
    result, error = QueueService.call_next(event_id, staff_id)
    if error:
        return error
    return jsonify(result), 200


# -----------------------------------------------------------------------
# Staff: mark active token as done
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>/done/<int:token_id>', methods=['POST'])
@role_required('staff', 'admin')
def mark_done(event_id, token_id):
    """POST /api/queue/:event_id/done/:token_id — Mark token consultation as completed."""
    result, error = QueueService.mark_done(event_id, token_id)
    if error:
        return error
    return jsonify(result), 200


# -----------------------------------------------------------------------
# Staff: skip a specific token
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>/skip/<int:token_id>', methods=['POST'])
@role_required('staff', 'admin')
def skip_token(event_id, token_id):
    """POST /api/queue/:event_id/skip/:token_id — Skip a specific token."""
    result, error = QueueService.skip_token(event_id, token_id)
    if error:
        return error
    return jsonify(result), 200


# -----------------------------------------------------------------------
# Staff: re-queue a previously skipped token
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>/requeue/<int:token_id>', methods=['POST'])
@role_required('staff', 'admin')
def requeue_token(event_id, token_id):
    """POST /api/queue/:event_id/requeue/:token_id — Put a skipped token back to waiting."""
    result, error = QueueService.requeue_token(event_id, token_id)
    if error:
        return error
    return jsonify(result), 200


# -----------------------------------------------------------------------
# Admin only: reset entire queue (emergency)
# -----------------------------------------------------------------------

@queue_bp.route('/<int:event_id>/reset', methods=['POST'])
@role_required('admin')
def reset_queue(event_id):
    """POST /api/queue/:event_id/reset — Reset all tokens to waiting (admin only)."""
    result, error = QueueService.reset_queue(event_id)
    if error:
        return error
    return jsonify(result), 200
