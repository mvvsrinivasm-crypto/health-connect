# HealthConnect
# AI-Powered Smart Community Healthcare & Personalized Wellness Platform

## Overview
HealthConnect is a community healthcare platform that combines health camp discovery, digital booking, live queue tracking, health checkup recording, personalized nutrition recommendations, and medicine reminders.

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Docker & Docker Compose

### 1. Start Database
```bash
docker compose up -d
```

### 2. Start Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
flask db upgrade
flask run
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6
- **Backend:** Python 3.11, Flask, SQLAlchemy
- **Database:** PostgreSQL 15
- **ML:** scikit-learn, pandas, numpy

## Status
🎉 **Phase 9 — Full End-to-End Integration & System Delivery Complete**

- 🧪 **Backend Test Suite**: 50 / 50 PASSED (100% pass rate across all 9 modules)
- 🏗️ **Frontend Production Build**: Clean Success (0 errors, 522ms build time)
- 🔒 **Security**: Role-Based Authorization (Patient, Staff, Admin) & JWT Bearer Auth
- ⚡ **Real-Time Queue Management**: Live polling & Token calling engine with automated ETAs
- 🥗 **Personalized Nutrition Engine**: Dynamic dietary & macro recommendations driven by clinical vitals
- 🔔 **In-App Notification Center**: Instant triggers on booking, queue call, and vitals recording
