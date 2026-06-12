# VoltTwin AI — GitHub Publication Guide

## Step 1: Install Git (if not already installed)

Download and install **Git for Windows**: https://git-scm.com/download/win

After installation, restart your terminal.

---

## Step 2: Run the Setup Script

Open **Command Prompt** or **Git Bash** in the `volttwin/` directory and run:

```bash
# If using Git Bash or terminal with git on PATH:
cd "C:\Users\Swastika\Downloads\VoltTwin_Docs\volttwin"
git init
git config user.email "your@email.com"
git config user.name "Your Name"
git checkout -b main
git add .
git commit -m "Initial VoltTwin AI MVP"
```

Or simply double-click **`git-setup.bat`** in the `volttwin/` folder.

---

## Step 3: Create GitHub Repository

1. Go to **https://github.com/new**
2. Fill in:
   - **Repository name**: `volttwin-ai`
   - **Description**: `⚡ Real-Time EV Battery Digital Twin Platform — AI-powered degradation prediction, health monitoring & scenario simulation`
   - **Visibility**: Public (for hackathon visibility) or Private
   - ⚠️ **Do NOT** check "Add a README file" — we already have one
   - ⚠️ **Do NOT** add .gitignore — we already have one
3. Click **Create repository**

---

## Step 4: Push to GitHub

After creating the repo, GitHub will show you commands. Use these:

```bash
git remote add origin https://github.com/YOUR_USERNAME/volttwin-ai.git
git push -u origin main
```

---

## Step 5: Recommended GitHub Settings

After pushing, configure these in your repo settings:

### Topics (for discoverability)
Add these topics to your repo:
```
ev-battery  digital-twin  machine-learning  xgboost  fastapi  nextjs  python  typescript  supabase  postgresql  hackathon
```

### About Section
- **Description**: ⚡ Real-Time EV Battery Digital Twin Platform
- **Website**: Your deployed frontend URL (e.g., https://volttwin-ai.vercel.app)

### GitHub Pages / Deployment (Optional)
Deploy the frontend to Vercel for a live demo link:
```bash
cd frontend
npx vercel --prod
```

---

## What's Included in the Commit

### ✅ Verified .gitignore Exclusions

| Pattern | Status |
|---|---|
| `node_modules/` | ✅ Excluded |
| `.next/` | ✅ Excluded |
| `venv/` | ✅ Excluded |
| `.env` | ✅ Excluded |
| `__pycache__/` | ✅ Excluded |
| `*.pyc` | ✅ Excluded |
| `ml/models/*.joblib` | ✅ Excluded |
| `.env.local` | ✅ Excluded |
| `.DS_Store` | ✅ Excluded |

### ✅ Files Included in Commit

| Area | Files |
|---|---|
| **Backend** | 33 Python files (FastAPI, ML, migrations) |
| **Frontend** | 45+ TypeScript/TSX files (pages, components, hooks) |
| **Database** | `schema.sql`, `seed.sql` |
| **Config** | `package.json`, `requirements.txt`, `alembic.ini`, `tailwind.config.ts` |
| **Env templates** | `backend/.env.example`, `frontend/.env.local.example` |
| **Documentation** | `README.md`, `LICENSE` |
| **Placeholder** | `backend/ml/models/.gitkeep` |

---

## Commit Message Convention (for future commits)

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add battery comparison view
fix: correct SOH calculation for LFP chemistry
docs: update API reference
chore: upgrade next.js to 15.3
ml: retrain XGBoost with expanded dataset
```

---

## Branch Strategy

```
main          ← production-ready code
├── develop   ← integration branch
│   ├── feature/battery-comparison
│   ├── feature/fleet-analytics
│   └── fix/telemetry-chart-timezone
```
