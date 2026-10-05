# HealthConnect — Production Deployment Guide

Target Architecture:
- **Frontend**: Vercel (React 19 + Vite 8)
- **Backend**: Render (Flask 3 + Gunicorn)
- **Database**: Neon PostgreSQL (Serverless)

---

## Architecture Overview

```
                    INTERNET (HTTPS)
                           |
          +----------------+----------------+
          |                                 |
       VERCEL                            RENDER
   (React Frontend)                 (Flask Backend)
   healthconnect.vercel.app         healthconnect.onrender.com
          |                                 |
          +---------- HTTP /api ------------+
                                            |
                                          NEON
                                     (PostgreSQL)
                                            |
                                        [REDIS]
                                  (Optional Rate-Limit)
```

---

## 1. Secret Key Generation

Generate two distinct 64-character hex strings for application secrets. **Never use development defaults in production.**

```bash
# Generate SECRET_KEY
python -c "import secrets; print(secrets.token_hex(32))"

# Generate JWT_SECRET_KEY (must be different from SECRET_KEY)
python -c "import secrets; print(secrets.token_hex(32))"
```

---

## 2. Neon PostgreSQL Setup

1. Create a project in your Neon console (or use your existing project).
2. Obtain your pooled connection string from the Neon dashboard:
   - Format: `postgresql://user:password@ep-xyz-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require`
3. If running initial database migrations/tables on Neon:
   ```bash
   cd backend
   DATABASE_URL="your-neon-url" .venv/bin/flask db upgrade
   ```
   *(Or run your initial schema setup script if applicable).*

---

## 3. Render Backend Setup (Flask + Gunicorn)

1. Sign in to [Render](https://render.com) and create a **New Web Service**.
2. Connect your Git repository.
3. Configure the service settings:
   - **Name**: `healthconnect-backend` (or your choice)
   - **Root Directory**: `backend`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn run:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
   - **Health Check Path**: `/api/health`
4. Set the following **Environment Variables** in Render Dashboard:

| Variable | Value / Description | Required |
| :--- | :--- | :--- |
| `APP_ENV` | `production` | Yes |
| `DATABASE_URL` | Neon PostgreSQL pooled connection string | Yes |
| `SECRET_KEY` | Generated 64-char random hex string | Yes |
| `JWT_SECRET_KEY` | Different generated 64-char random hex string | Yes |
| `JWT_ACCESS_TOKEN_EXPIRES` | `3600` (or desired session expiration in seconds) | Optional (default: 3600) |
| `CORS_ORIGINS` | Deployed Vercel URL, e.g. `https://healthconnect.vercel.app` | Yes (set after step 9) |
| `RATELIMIT_STORAGE_URI` | `memory://` (or `redis://...` if using Redis) | Optional (default: `memory://`) |

> **Note on Rate Limiting**: `memory://` is acceptable for a single-instance basic deployment. For multi-worker or multi-instance deployments where rate limits must be shared across processes, provide a Redis URL via `RATELIMIT_STORAGE_URI`.

---

## 4. Vercel Frontend Setup (React 19 + Vite 8)

1. Sign in to [Vercel](https://vercel.com) and click **Add New Project**.
2. Import your Git repository.
3. Configure project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
4. Set the **Environment Variable** in Vercel Dashboard:

| Variable | Value | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `https://healthconnect-backend.onrender.com` | Deployed Render backend URL |

> **URL Construction Safety**: The frontend client automatically normalizes `VITE_API_BASE_URL` by trimming trailing slashes and ensuring the `/api` prefix matches Flask blueprints. Setting either `https://your-backend.onrender.com` or `https://your-backend.onrender.com/api` resolves correctly without `/api/api` duplication.
>
> **SPA Routing**: `frontend/vercel.json` provides rewrite rules (`/(.*)` -> `/`) so that client-side page refreshes (e.g. `/login`, `/patient-dashboard`) resolve to `index.html` without 404 errors.

---

## 5. Recommended Deployment Order

Follow these steps in sequence:

- **STEP 1: Verify local backend**  
  Ensure backend starts and connects to database locally.
- **STEP 2: Verify local frontend**  
  Ensure frontend dev server runs and connects via local Vite proxy (`/api`).
- **STEP 3: Verify tests**  
  Run test suite: `cd backend && pytest`. Confirm 50/50 pass.
- **STEP 4: Deploy backend to Render**  
  Create Web Service with Root Directory: `backend`.
- **STEP 5: Configure Render environment variables**  
  Set `APP_ENV=production`, `DATABASE_URL`, `SECRET_KEY`, `JWT_SECRET_KEY`.
- **STEP 6: Confirm backend is running**  
  Verify Render deployment log and test endpoint: `https://YOUR-BACKEND.onrender.com/api/health`.
- **STEP 7: Get Render backend URL**  
  Copy your Render URL (e.g., `https://healthconnect-api.onrender.com`).
- **STEP 8: Set Vercel environment variable**  
  In Vercel project settings, set `VITE_API_BASE_URL=https://YOUR-BACKEND.onrender.com`.
- **STEP 9: Deploy frontend to Vercel**  
  Deploy from `frontend/` directory. Copy your assigned Vercel URL (e.g., `https://healthconnect.vercel.app`).
- **STEP 10: Configure backend CORS**  
  In Render Environment settings, set `CORS_ORIGINS=https://YOUR-FRONTEND.vercel.app`.
- **STEP 11: Redeploy backend (if required)**  
  Render automatically reloads environment variables. Verify live.
- **STEP 12: Test the complete application**  
  Perform end-to-end smoke testing using the checklist below.

---

## 6. Post-Deployment Verification Checklist

### Authentication
- [ ] User registration works (Patient, Doctor, Staff)
- [ ] User login returns valid JWT token and redirects to correct dashboard
- [ ] User logout invalidates session and clears localStorage
- [ ] JWT authentication guards protected routes

### Patient Features
- [ ] Patient dashboard loads stats and upcoming appointments
- [ ] Health Camps list loads from database
- [ ] Health Camp registration/booking completes successfully
- [ ] Token generation works and displays active queue number
- [ ] Active token displays real-time queue position
- [ ] Token cancellation functions properly
- [ ] Token history records previous visits
- [ ] Health Records page displays patient medical history
- [ ] Nutrition recommendations page loads diet guidelines

### Staff & Doctor Features
- [ ] Staff/Doctor queue view loads active camp patients
- [ ] Patient checkup workflow functions (call next, mark done, skip)
- [ ] Vitals recording works and saves to patient record
- [ ] Clinical notes and prescriptions save accurately

### Admin Features
- [ ] Admin login and dashboard load
- [ ] User management lists all registered accounts
- [ ] Staff and Doctor approval workflow functions
- [ ] Health camp event creation and management work

### Infrastructure & Security
- [ ] Frontend communicates with Render backend over HTTPS
- [ ] CORS headers allow requests from Vercel domain only
- [ ] Database connection works with connection pooling and SSL
- [ ] No localhost API URLs remain in production bundles
- [ ] No `/api/api` URL path duplication
- [ ] No CORS errors in browser console
- [ ] No exposed secrets in Git repository or client bundles
- [ ] Single Page Application deep routes (e.g. `/login`, `/events`) reload without 404
