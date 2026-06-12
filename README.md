<div align="center">

<img src="https://img.shields.io/badge/VoltTwin_AI-EV_Battery_Intelligence-00D68F?style=for-the-badge&logo=lightning&logoColor=white" alt="VoltTwin AI" />

# ⚡ VoltTwin AI

### Real-Time EV Battery Digital Twin Platform

*Predict. Monitor. Optimize. Every charge, every cycle.*

[![Next.js](https://img.shields.io/badge/Next.js_15-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![XGBoost](https://img.shields.io/badge/XGBoost-ML-FF6600?style=flat-square&logo=python&logoColor=white)](https://xgboost.readthedocs.io/)
[![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech/)
[![Supabase](https://img.shields.io/badge/Supabase_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

[**Live Demo**](#demo-mode) • [**Docs**](#api-reference) • [**Quick Start**](#quick-start) • [**Architecture**](#architecture)

</div>

---

## 📖 Overview

**VoltTwin AI** is a full-stack, AI-powered **battery digital twin platform** for electric vehicles. It creates a real-time software replica of each battery, tracks degradation over time, and uses machine learning to predict future health — giving EV owners, fleet operators, and service centers the intelligence they need to maximize battery life and prevent failures.

### 🎯 The Problem

EV battery degradation is unpredictable, costly, and often detected too late. A battery that fails prematurely can cost $10,000+ to replace. Current tools offer no proactive intelligence.

### 💡 The Solution

VoltTwin AI creates a **digital twin** for every battery — a continuously updated AI model that mirrors the physical battery state, predicts degradation trajectories, and fires alerts before problems become failures.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔋 **Battery Digital Twin** | Real-time software replica tracking SOH, SOC, voltage, temperature, and internal resistance |
| 📈 **Degradation Prediction** | XGBoost model forecasts State of Health at 30, 90, and 180 days |
| ⏱️ **Remaining Useful Life** | Estimates days until battery reaches end-of-life threshold |
| 🚨 **Intelligent Alerts** | Automated alerts for thermal events, rapid degradation, low SOC, and anomalies |
| 🎮 **Scenario Simulator** | Test 4 charging scenarios (Fast Charge / Heat Stress / Deep Discharge / Normal) |
| 🔐 **Auth System** | Supabase email/password authentication with role-based access |
| 📊 **Fleet Dashboard** | Aggregate view across all batteries with health distribution analytics |
| 🌙 **Dark UI** | Stunning glassmorphism dashboard with electric green accents |

---

## 🖥️ Screenshots

> **Dashboard** — Fleet overview with health distribution, live alerts, and quick actions

> **Battery Digital Twin** — Animated SVG health gauge, telemetry charts, SOH forecast, AI insights

> **Scenario Simulator** — Interactive parameter sliders with degradation impact results

> **Alert Center** — Severity-filtered alerts with real-time badge counts

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    VoltTwin AI Stack                     │
├──────────────┬──────────────────┬───────────────────────┤
│   Frontend   │     Backend      │       AI / ML          │
│  Next.js 15  │    FastAPI       │  XGBoost (SOH pred.)  │
│  Tailwind    │    SQLAlchemy    │  Isolation Forest      │
│  shadcn/ui   │    Alembic       │  (anomaly detection)  │
│  Recharts    │    Supabase Auth │  Pandas + Scikit-learn │
│  Framer Mo.  │    Neon PG       │  Synthetic IoT data   │
└──────────────┴──────────────────┴───────────────────────┘
```

### Project Structure

```
volttwin/
├── frontend/                    # Next.js 15 App Router
│   ├── app/
│   │   ├── (auth)/              # Login, Register
│   │   └── (dashboard)/         # Dashboard, Batteries, Alerts, Simulator
│   ├── components/
│   │   ├── ui/                  # 16 shadcn/ui components
│   │   ├── charts/              # HealthGauge, DegradationChart, TelemetryChart, SOCChart
│   │   ├── dashboard/           # StatsCard, BatteryCard, AlertBanner
│   │   ├── simulator/           # ScenarioForm
│   │   └── layout/              # Sidebar, Navbar
│   ├── hooks/                   # useAuth, useBattery, useAlerts
│   ├── lib/                     # API client, Supabase, mock data, utils
│   └── types/                   # TypeScript interfaces
│
├── backend/                     # FastAPI Application
│   ├── app/
│   │   ├── models/              # SQLAlchemy ORM (Battery, Vehicle, Telemetry, Alert, Prediction, Simulation)
│   │   ├── schemas/             # Pydantic v2 request/response models
│   │   ├── routers/             # 5 routers, 15 endpoints
│   │   └── services/            # ml_service, alert_service, twin_service
│   ├── ml/
│   │   ├── synthetic_data.py    # Realistic battery telemetry generator
│   │   ├── features.py          # 14 engineered features
│   │   ├── train.py             # XGBoost + IsolationForest training pipeline
│   │   └── predict.py           # SOH trajectory + anomaly inference
│   └── alembic/                 # Database migrations
│
└── database/
    ├── schema.sql               # Full 7-table schema with indexes & views
    └── seed.sql                 # Demo data (3 batteries, vehicles, alerts)
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.11+
- **Git**

### Clone

```bash
git clone https://github.com/YOUR_USERNAME/volttwin-ai.git
cd volttwin-ai
```

---

### 🔴 Demo Mode (No credentials required)

The app works fully offline with synthetic data — no Supabase or Neon account needed.

**Frontend:**
```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
# Click "Enter Demo Mode" on the login page
```

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000/docs
```

ML models auto-train on first startup (~10 seconds). No database needed in dev mode.

---

### 🟢 Full Setup (With Supabase + Neon)

#### 1. Neon PostgreSQL

1. Create free account at [neon.tech](https://neon.tech)
2. Create a new project → copy the connection string
3. Add to `backend/.env`:
   ```
   DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
   ```
4. Run migrations:
   ```bash
   cd backend
   alembic upgrade head
   ```

#### 2. Supabase Auth

1. Create free project at [supabase.com](https://supabase.com)
2. Go to **Project Settings → API** and copy:
   - Project URL → `SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
3. Go to **Settings → Auth → JWT** → copy JWT secret → `SUPABASE_JWT_SECRET`
4. Enable **Email** auth provider

#### 3. Environment Files

**`backend/.env`**
```env
DATABASE_URL=YOUR_NEON_CONNECTION_STRING
SUPABASE_URL=YOUR_SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
SUPABASE_JWT_SECRET=YOUR_SUPABASE_JWT_SECRET
CORS_ORIGINS=http://localhost:3000
ENVIRONMENT=development
SECRET_KEY=your-random-32-char-secret-key
```

**`frontend/.env.local`**
```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 🤖 AI / ML System

### Models

#### XGBoost SOH Predictor
- **Input**: 14 engineered features from telemetry history
- **Output**: Predicted SOH at +30, +90, +180 days; RUL in days; confidence score
- **Training**: 500 synthetic batteries with varied chemistry, age, and usage patterns
- **Features**: `mean_voltage`, `std_voltage`, `mean_temp`, `max_temp`, `temp_variance`, `mean_soc`, `min_soc`, `mean_current`, `cycle_count`, `soh`, `capacity_fade`, `avg_power`, `mean_internal_resistance`, `delta_soh_rate`

#### Isolation Forest Anomaly Detector
- **Input**: Same 14 features
- **Output**: Anomaly flag (True/False) per reading
- **Training**: 300 synthetic batteries in normal operating conditions
- **Use**: Triggers automatic anomaly alerts in real-time

#### Health Score Formula
```
health_score = SOH × 0.5 + (100 - temp_penalty) × 0.2 + (100 - cycle_penalty) × 0.3
```

#### Supported Battery Chemistries
| Chemistry | Voltage Range | Typical EV Use |
|---|---|---|
| NMC | 3.0 – 4.2 V | Tesla, BMW, Hyundai |
| LFP | 2.5 – 3.65 V | BYD, Tesla Standard Range |
| NCA | 3.0 – 4.2 V | Tesla (older models) |

---

## 📡 API Reference

Interactive docs available at **`http://localhost:8000/docs`** (Swagger UI) or **`/redoc`**.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Health check + ML model status |
| `GET` | `/batteries` | ✅ | List user's batteries |
| `POST` | `/batteries` | ✅ | Create battery + vehicle (seeds 30d telemetry) |
| `GET` | `/batteries/{id}` | ✅ | Battery detail + latest telemetry |
| `DELETE` | `/batteries/{id}` | ✅ | Delete battery |
| `GET` | `/telemetry/{id}` | ✅ | Telemetry history (hours/limit params) |
| `POST` | `/telemetry/{id}/simulate` | ✅ | Generate new synthetic reading |
| `GET` | `/predictions/{id}` | ✅ | Latest ML prediction |
| `POST` | `/predictions/{id}/run` | ✅ | Run fresh XGBoost prediction |
| `GET` | `/alerts` | ✅ | All alerts (severity/read filters) |
| `PATCH` | `/alerts/{id}/read` | ✅ | Mark alert as read |
| `DELETE` | `/alerts/{id}` | ✅ | Dismiss alert |
| `POST` | `/simulator/run` | ✅ | Run scenario simulation |

---

## 👥 User Roles

| Role | Access |
|---|---|
| **EV Owner** | Monitor own vehicle battery |
| **Fleet Operator** | Manage multiple vehicles across a fleet |
| **Service Center** | View customer battery diagnostics |
| **Manufacturer** | Analytics across the full battery population |

---

## 🗄️ Database Schema

7 tables with compound indexes, triggers, and materialized views:

```sql
user_profiles → vehicles → batteries → telemetry
                                     → predictions
                                     → alerts
                                     → simulations
```

See [`database/schema.sql`](database/schema.sql) for the full annotated schema.

---

## 🛠️ Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend Framework | Next.js | 15.0 |
| UI Library | React | 18.3 |
| Styling | Tailwind CSS | 3.4 |
| Component Library | shadcn/ui (manual) | — |
| Charts | Recharts | 2.12 |
| Animations | Framer Motion | 11.3 |
| Backend Framework | FastAPI | 0.111+ |
| ORM | SQLAlchemy | 2.0 |
| Migrations | Alembic | 1.13+ |
| Auth | Supabase Auth | 2.45 |
| Database | Neon PostgreSQL | — |
| ML — Gradient Boosting | XGBoost | 2.x |
| ML — Anomaly Detection | Scikit-learn IsolationForest | 1.5+ |
| ML — Data Processing | Pandas + NumPy | 2.x |
| Model Persistence | Joblib | — |

---

## 🧪 Development

### Running Tests

```bash
# Backend
cd backend
pip install pytest httpx
python -m pytest tests/ -v

# Frontend
cd frontend
npm run lint
npm run build   # validates TypeScript + all pages
```

### Generating Fresh Synthetic Data

```bash
cd backend
python -c "from ml.synthetic_data import generate_telemetry_series; print(generate_telemetry_series('NMC', 95.0, days=7)[0])"
```

### Re-training ML Models

```bash
cd backend
python -c "from ml.train import train_xgboost_model, train_isolation_forest; train_xgboost_model(); train_isolation_forest()"
```

---

## 🚢 Deployment

### Frontend → Vercel

```bash
cd frontend
npx vercel --prod
```

Set environment variables in the Vercel dashboard.

### Backend → Railway / Render

```bash
# Procfile (add to backend/)
echo "web: uvicorn app.main:app --host 0.0.0.0 --port $PORT" > backend/Procfile
```

Set all `backend/.env` variables in your hosting provider's dashboard.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit: `git commit -m 'feat: add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgements

- [Supabase](https://supabase.com) — Auth & storage infrastructure
- [Neon](https://neon.tech) — Serverless PostgreSQL
- [XGBoost](https://xgboost.ai) — Gradient boosting framework
- [shadcn/ui](https://ui.shadcn.com) — Component design system
- [Recharts](https://recharts.org) — React charting library

---

<div align="center">

Built with ⚡ for the EV revolution

**VoltTwin AI** — *Powering the future of battery intelligence*

</div>
