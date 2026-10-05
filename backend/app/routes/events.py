"""
Event routes.

Endpoints:
  GET    /api/events              (Public)
  POST   /api/events              (Admin)
  GET    /api/events/:id          (Public)
  PUT    /api/events/:id          (Admin)
  PATCH  /api/events/:id/status   (Admin)
  POST   /api/events/:id/book     (Patient)
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError

from ..schemas.event import EventSchema
from ..services.event_service import EventService
from ..services.booking_service import BookingService
from ..utils.decorators import role_required
from ..utils.errors import validation_error, api_error

events_bp = Blueprint('events', __name__, url_prefix='/api/events')
event_schema = EventSchema()


from ..utils.cache import events_cache
import hashlib
import json

@events_bp.route('', methods=['GET'])
def list_events():
    """GET /api/events — Public listing of health camps."""
    cache_key = request.full_path
    cached = events_cache.get(cache_key)
    
    if cached:
        events, etag = cached
    else:
        status = request.args.get('status')
        event_type = request.args.get('event_type')
        events = EventService.get_events(status=status, event_type=event_type)
        etag = hashlib.md5(json.dumps(events, sort_keys=True).encode('utf-8')).hexdigest()
        events_cache.set(cache_key, (events, etag), 10)
        
    if request.headers.get('If-None-Match') == etag:
        return '', 304

    response = jsonify({'events': events})
    response.headers['Cache-Control'] = 'public, max-age=5, stale-while-revalidate=30'
    response.set_etag(etag)
    return response, 200


@events_bp.route('/<int:event_id>', methods=['GET'])
def get_event(event_id):
    """GET /api/events/:id — Detailed event view."""
    cache_key = request.full_path
    cached = events_cache.get(cache_key)
    
    if cached:
        event, etag = cached
    else:
        event, error = EventService.get_event_by_id(event_id)
        if error:
            return error
        etag = hashlib.md5(json.dumps(event, sort_keys=True).encode('utf-8')).hexdigest()
        events_cache.set(cache_key, (event, etag), 10)

    if request.headers.get('If-None-Match') == etag:
        return '', 304

    response = jsonify({'event': event})
    response.headers['Cache-Control'] = 'public, max-age=5, stale-while-revalidate=30'
    response.set_etag(etag)
    return response, 200


@events_bp.route('', methods=['POST'])
@role_required('admin')
def create_event():
    """POST /api/events — Create a new health camp (Admin only)."""
    json_data = request.get_json()
    if not json_data:
        return api_error('BAD_REQUEST', 'Request body must be JSON', http_status=400)

    try:
        data = event_schema.load(json_data)
    except ValidationError as err:
        return validation_error('Validation failed', err.messages)

    event, error = EventService.create_event(data)
    if error:
        return error

    return jsonify({'event': event}), 201


@events_bp.route('/<int:event_id>', methods=['PUT'])
@role_required('admin')
def update_event(event_id):
    """PUT /api/events/:id — Update event details (Admin only)."""
    json_data = request.get_json()
    if not json_data:
        return api_error('BAD_REQUEST', 'Request body must be JSON', http_status=400)

    try:
        data = event_schema.load(json_data, partial=True)
    except ValidationError as err:
        return validation_error('Validation failed', err.messages)

    event, error = EventService.update_event(event_id, data)
    if error:
        return error

    return jsonify({'event': event}), 200


@events_bp.route('/<int:event_id>/status', methods=['PATCH'])
@role_required('admin')
def update_status(event_id):
    """PATCH /api/events/:id/status — Open/Close/Cancel event (Admin only)."""
    json_data = request.get_json()
    if not json_data or 'status' not in json_data:
        return api_error('BAD_REQUEST', 'Status field is required', http_status=400)

    event, error = EventService.change_event_status(event_id, json_data['status'])
    if error:
        return error

    return jsonify({'event': event}), 200


@events_bp.route('/<int:event_id>/book', methods=['POST'])
@role_required('patient')
def book_event(event_id):
    """POST /api/events/:id/book — Patient books a health camp spot."""
    current_patient_id = int(get_jwt_identity())
    booking, error = BookingService.book_event(current_patient_id, event_id)
    if error:
        return error

    return jsonify({'booking': booking}), 201
