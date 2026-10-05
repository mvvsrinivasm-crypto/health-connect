import time
import os
import threading
import logging
from functools import wraps
from sqlalchemy import event, exc, select
from sqlalchemy.engine import Engine
from flask import current_app

logger = logging.getLogger(__name__)

# Cheap idle check logic
@event.listens_for(Engine, "checkout")
def checkout(dbapi_connection, connection_record, connection_proxy):
    pid = os.getpid()
    if connection_record.info.get("pid") != pid:
        connection_record.info["pid"] = pid
        connection_record.info["last_used"] = time.time()
        return

    last_used = connection_record.info.get("last_used", 0)
    # Ping if idle for > 60s
    if (time.time() - last_used) > 60:
        cursor = dbapi_connection.cursor()
        try:
            cursor.execute("SELECT 1")
        except exc.OperationalError:
            raise exc.DisconnectionError()
        finally:
            cursor.close()
    
    connection_record.info["last_used"] = time.time()

@event.listens_for(Engine, "checkin")
def checkin(dbapi_connection, connection_record):
    connection_record.info["last_used"] = time.time()

def start_keepalive_thread(app):
    if app.config.get('TESTING'):
        return
        
    if os.environ.get('WERKZEUG_RUN_MAIN') == 'false':
        return

    interval = int(os.environ.get('DB_KEEPALIVE_SECONDS', 120))
    if interval <= 0:
        return

    def keepalive_job():
        from ..extensions import db
        while True:
            time.sleep(interval)
            try:
                with app.app_context():
                    db.session.execute(select(1)).scalar()
                    logger.debug("DB keepalive tick")
            except Exception as e:
                logger.warning(f"DB keepalive failed: {e}")

    thread = threading.Thread(target=keepalive_job, daemon=True)
    thread.start()
    logger.info(f"Started DB keepalive thread (interval={interval}s)")

def retry_on_dead_connection(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        from ..extensions import db
        try:
            return func(*args, **kwargs)
        except (exc.OperationalError, exc.DBAPIError) as e:
            logger.warning(f"DB connection error in {func.__name__}: {e}. Retrying once...")
            db.session.rollback()
            # Dispose connection pool so we get fresh connections
            db.engine.dispose()
            return func(*args, **kwargs)
    return wrapper
