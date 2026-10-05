import time
import threading

class SimpleTTLCache:
    def __init__(self):
        self.cache = {}
        self.lock = threading.Lock()

    def get(self, key):
        with self.lock:
            entry = self.cache.get(key)
            if entry is None:
                return None
            val, expiry = entry
            if time.time() > expiry:
                del self.cache[key]
                return None
            return val

    def set(self, key, value, ttl_seconds):
        with self.lock:
            self.cache[key] = (value, time.time() + ttl_seconds)
            
    def delete(self, key):
        with self.lock:
            if key in self.cache:
                del self.cache[key]
                
    def clear(self):
        with self.lock:
            self.cache.clear()

# Cache for active status of users (id -> is_active)
# Has a 30s TTL, creating a 30s revocation window when a user is deactivated.
user_active_cache = SimpleTTLCache()

# Cache for public GET /api/events and /api/events/<id>
events_cache = SimpleTTLCache()
