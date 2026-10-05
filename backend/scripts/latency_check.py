import requests
import time
import os
from sqlalchemy import create_engine, text

API_URL = "http://127.0.0.1:5001/api"
USERS = {
    'admin': 'admin@healthconnect.org',
    'staff': 'staff1@healthconnect.org',
    'patient': 'patient1@healthconnect.org'
}
PASSWORD = "password123"

def get_token(email, password):
    res = requests.post(f"{API_URL}/auth/login", json={"email": email, "password": password})
    if res.status_code == 200:
        return res.json()['token']
    raise Exception(f"Login failed for {email}")

def measure_endpoint(method, url, token=None, json=None, iterations=5):
    headers = {}
    if token:
        headers['Authorization'] = f"Bearer {token}"
        
    times = []
    queries = 0
    db_ms_avg = 0.0
    
    for i in range(iterations):
        if method == "GET":
            res = requests.get(url, headers=headers)
        elif method == "POST":
            res = requests.post(url, headers=headers, json=json)
            
        if res.status_code not in (200, 201):
            print(f"Error {res.status_code} on {url}: {res.text}")
            continue
            
        total_time = float(res.headers.get('X-Response-Time-ms', 0))
        if i == 0:
            print(f"  [Cold] {total_time:.2f}ms")
        else:
            times.append(total_time)
            
        if i == iterations - 1:
            queries = int(res.headers.get('X-DB-Queries', 0))
            db_time_raw = 0
            db_ms_avg = float(db_time_raw) # wait, db_ms not returned in headers yet

    if not times:
        return 0, 0, 0, 0
    
    times.sort()
    p50 = times[len(times)//2]
    p95 = times[int(len(times)*0.95)] if len(times) >= 2 else times[-1]
    
    return queries, p50, p95, 0

def measure_rtt():
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), '../.env'))
    db_url = os.environ.get('DATABASE_URL')
    if db_url and db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
    if not db_url:
        return 0
    engine = create_engine(db_url)
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
        start = time.time()
        conn.execute(text("SELECT 1"))
        return (time.time() - start) * 1000

def main():
    print("Measuring DB RTT...")
    rtt = measure_rtt()
    print(f"DB RTT: {rtt:.2f}ms")
    
    tokens = {}
    for role, email in USERS.items():
        try:
            tokens[role] = get_token(email, PASSWORD)
        except Exception as e:
            print(e)
            return

    endpoints = [
        ("GET", f"{API_URL}/auth/me", tokens['patient'], None),
        ("GET", f"{API_URL}/events", None, None),
        ("GET", f"{API_URL}/events/1", None, None),
        ("GET", f"{API_URL}/patient/dashboard", tokens['patient'], None),
        ("GET", f"{API_URL}/queue/1", None, None),
        ("GET", f"{API_URL}/queue/1/my-position", tokens['patient'], None),
        ("GET", f"{API_URL}/notifications/unread-count", tokens['patient'], None),
        ("GET", f"{API_URL}/notifications", tokens['patient'], None),
        ("GET", f"{API_URL}/health-records/my-records", tokens['patient'], None),
        ("GET", f"{API_URL}/nutrition/recommendations", tokens['patient'], None)
    ]
    
    print("\nEndpoint | Queries | p50 (ms) | p95 (ms)")
    print("-" * 50)
    for method, url, token, payload in endpoints:
        print(f"Measuring {method} {url.replace(API_URL, '')}...")
        q, p50, p95, db_share = measure_endpoint(method, url, token, payload)
        print(f"{method} {url.replace(API_URL, '')} | {q} | {p50:.2f} | {p95:.2f}")

if __name__ == "__main__":
    main()
