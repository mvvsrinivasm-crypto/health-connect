"""
Health Records route handlers.

Endpoints:
  POST /api/health-records                 (staff, admin) create record
  GET  /api/health-records/my-records      (patient) list own records
  GET  /api/health-records/event/:event_id (staff, admin) list event records
  GET  /api/health-records/token/:token_id (patient, staff, admin) record for token
  GET  /api/health-records/:id             (patient, staff, admin) record by ID
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from marshmallow import ValidationError

from ..services.health_service import HealthRecordService
from ..schemas.health_record import CreateHealthRecordSchema
from ..utils.decorators import role_required
from ..utils.errors import validation_error
from ..models.user import User
from ..extensions import db

health_records_bp = Blueprint('health_records', __name__, url_prefix='/api/health-records')


@health_records_bp.route('', methods=['POST'])
@role_required('staff', 'admin')
def create_health_record():
    """POST /api/health-records — Create vitals record for completed token."""
    staff_id = int(get_jwt_identity())
    json_data = request.get_json() or {}

    schema = CreateHealthRecordSchema()
    try:
        data = schema.load(json_data)
    except ValidationError as err:
        return validation_error('Invalid health record data', err.messages)

    result, error = HealthRecordService.create_record(staff_id, data)
    if error:
        return error

    return jsonify({'health_record': result, 'message': 'Health record created successfully'}), 201


@health_records_bp.route('/my-records', methods=['GET'])
@role_required('patient')
def get_my_records():
    """GET /api/health-records/my-records — Patient views all their health records."""
    patient_id = int(get_jwt_identity())
    records = HealthRecordService.get_records_for_patient(patient_id)
    return jsonify({'health_records': records}), 200


@health_records_bp.route('/event/<int:event_id>', methods=['GET'])
@role_required('staff', 'admin')
def get_event_records(event_id):
    """GET /api/health-records/event/:event_id — Staff/Admin views all records for an event."""
    records = HealthRecordService.get_records_for_event(event_id)
    return jsonify({'health_records': records}), 200


@health_records_bp.route('/token/<int:token_id>', methods=['GET'])
@role_required('patient', 'staff', 'admin')
def get_token_record(token_id):
    """GET /api/health-records/token/:token_id — Get record by token ID."""
    from flask import g
    user = g.current_user
    requesting_user = {'id': user.id, 'role': user.role}

    result, error = HealthRecordService.get_record_by_token_id(token_id, requesting_user)
    if error:
        return error

    return jsonify({'health_record': result}), 200


@health_records_bp.route('/<int:record_id>', methods=['GET'])
@role_required('patient', 'staff', 'admin')
def get_record(record_id):
    """GET /api/health-records/:id — Get health record by ID."""
    from flask import g
    user = g.current_user
    requesting_user = {'id': user.id, 'role': user.role}

    result, error = HealthRecordService.get_record_by_id(record_id, requesting_user)
    if error:
        return error

    return jsonify({'health_record': result}), 200
