import time
import os
import logging
from flask import request, g
from sqlalchemy import event
from sqlalchemy.engine import Engine

logger = logging.getLogger(__name__)

def setup_profiling(app):
    if os.environ.get('PROFILE_REQUESTS') != '1':
        return

    @app.before_request
    def before_request():
        g.start_time = time.time()
        g.db_queries = 0
        g.db_time = 0.0

    @app.after_request
    def after_request(response):
        if not hasattr(g, 'start_time'):
            return response
            
        total_time = (time.time() - g.start_time) * 1000
        queries = getattr(g, 'db_queries', 0)
        db_time = getattr(g, 'db_time', 0.0) * 1000

        response.headers['X-Response-Time-ms'] = f"{total_time:.2f}"
        response.headers['X-DB-Queries'] = str(queries)

        logger.info(
            f"METHOD {request.method} {request.path} {response.status_code} "
            f"{total_time:.2f}ms {queries} queries {db_time:.2f}db_ms"
        )
        return response

@event.listens_for(Engine, "before_cursor_execute")
def before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
    if os.environ.get('PROFILE_REQUESTS') == '1':
        context._query_start_time = time.time()

@event.listens_for(Engine, "after_cursor_execute")
def after_cursor_execute(conn, cursor, statement, parameters, context, executemany):
    if os.environ.get('PROFILE_REQUESTS') == '1' and hasattr(context, '_query_start_time'):
        total = time.time() - context._query_start_time
        try:
            g.db_time += total
            g.db_queries += 1
        except Exception:
            pass
        if total > 0.2:
            logger.warning(f"Slow query ({total:.3f}s): {statement[:200]}...")
