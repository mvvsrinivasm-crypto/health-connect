"""
Health check route — verifies the API and database are operational.
"""

import time
from flask import Blueprint, jsonify
from ..extensions import db

health_bp = Blueprint('health', __name__, url_prefix='/api')


@health_bp.route('/health', methods=['GET'])
def health_check():
    """
    GET /api/health

    Returns the health status of the API and database connection.
    Used by the frontend to verify backend connectivity.
    """
    status = {
        'status': 'healthy',
        'service': 'HealthConnect API',
        'version': '0.1.0',
        'database': 'disconnected',
        'db_latency_ms': None
    }

    connected = False
    for attempt in range(2):
        try:
            start_time = time.perf_counter()
            db.session.execute(db.text('SELECT 1'))
            latency_ms = (time.perf_counter() - start_time) * 1000
            
            status['database'] = 'connected'
            status['db_latency_ms'] = round(latency_ms, 2)
            connected = True
            break
        except Exception:
            if attempt == 0:
                time.sleep(1)
                continue
    
    if not connected:
        status['status'] = 'degraded'
        status['database'] = 'disconnected'

    http_status = 200 if status['status'] == 'healthy' else 503
    return jsonify(status), http_status
