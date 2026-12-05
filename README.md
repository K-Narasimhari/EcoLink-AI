# EcoLink AI – Smart Waste Intelligence Platform

EcoLink AI is a full-stack waste reporting, Google Gemini AI image analysis, GPS mapping, hotspot clustering, and cleanup tracking platform.

## Architecture

- **Frontend (`src/`):** React 19, TypeScript, Vite, Tailwind CSS, React Router, Leaflet / React Leaflet, Recharts, Lucide React.
- **Backend (`backend/`):** Python, FastAPI, Uvicorn, SQLite (`backend/data/ecolink.db`), local image storage (`backend/uploads/`), and Google Gemini API (`google-genai`).

## Key Capabilities

1. **Two Independent Reporting Options** (`/report`):
   - **Option A – AI-Powered Waste Analysis (Google Gemini):** Sends the uploaded image to the FastAPI backend, which calls Google Gemini Vision and returns structured waste material, accumulation pattern, environmental concerns, recyclability/compostability, and disposal guidance.
   - **Option B – Direct Image Upload (No AI):** Uploads the image and saves the report directly without calling Gemini. Automatically available as a fallback if Gemini is unavailable.
2. **Mandatory GPS & Interactive Map Pin Selection:** Captures browser GPS coordinates with accuracy in metres, or allows manual map-pin adjustment and coordinate entry.
3. **Persistent Storage & Cleanup Lifecycle:** Incident records, uploaded images, verification checklists, before/after cleanup photos, and activity logs persist in SQLite.
4. **Spatial Hotspot Monitoring:** Clusters nearby real reports (`>= 2` within a configurable radius) to identify recurring waste hotspots.

## Local Setup

### 1. Backend (FastAPI)

```powershell
cd backend
copy .env.example .env
# Edit backend\.env and set GEMINI_API_KEY=your_new_api_key
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Or from the repository root:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend (Vite + React)

```powershell
copy .env.example .env.local
# Ensure VITE_API_BASE_URL=http://127.0.0.1:8000
npm install
npm run dev
```

## Verification Commands

```powershell
npm run lint
npx tsc -p tsconfig.app.json --noEmit
npm run build
.\backend\.venv\Scripts\python.exe -m pytest backend/tests/test_api.py -v
```
