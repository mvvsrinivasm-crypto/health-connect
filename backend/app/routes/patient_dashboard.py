"""
Patient Dashboard route handler.
"""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.patient_dashboard_service import PatientDashboardService
from ..utils.decorators import role_required
from ..models.user import User
from ..extensions import db

patient_dashboard_bp = Blueprint('patient_dashboard', __name__, url_prefix='/api/patient')


@patient_dashboard_bp.route('/dashboard', methods=['GET'])
@jwt_required()
@role_required('patient', 'staff', 'admin')
def get_dashboard():
    """GET /api/patient/dashboard — Get aggregated wellness summary for current patient."""
    from flask import g
    user = g.current_user
    current_user_id = user.id

    target_patient_id = current_user_id
    # If staff/admin specifies a patient_id query param, allow viewing that patient's dashboard
    if user.role in ['staff', 'admin'] and request.args.get('patient_id'):
        target_patient_id = int(request.args.get('patient_id'))

    data, error = PatientDashboardService.get_dashboard_summary(target_patient_id)
    if error:
        return error

    return jsonify(data), 200
