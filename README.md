# AI Clean City Co-Pilot

**Predict. Prevent. Keep Cities Clean.**

An AI-assisted civic management platform: citizens report issues by photo, an AI vision layer
classifies and de-duplicates them, and a prediction engine flags wards likely to have garbage
overflow, illegal dumping, pollution, or road-damage risk *before* complaints pile up. Government
officers get a dashboard, heatmap, analytics, and route-optimized cleanup dispatch.

This is a **working hackathon MVP**, not a finished enterprise deployment — see "Honest scope"
below for exactly what's real vs. stubbed.

---

## Architecture

```
ai-clean-city-copilot/
├── backend/                 # Node.js + Express REST API
│   ├── src/
│   │   ├── config/          # MySQL pool, Cloudinary (with local-disk fallback)
│   │   ├── middleware/      # JWT auth, role guard, rate limiting, upload, errors
│   │   ├── services/        # AI vision, duplicate detection, prediction engine, route optimization
│   │   ├── controllers/     # Route handlers per domain
│   │   ├── routes/          # Express routers
│   │   ├── app.js           # Express app wiring
│   │   └── server.js        # Entry point
│   ├── database/
│   │   ├── schema.sql       # Full normalized MySQL schema (10 tables, FKs, indexes)
│   │   └── seed.sql         # Demo wards, users, teams, complaints, predictions
│   └── package.json
├── frontend/                 # React + Vite + Tailwind
│   └── src/
│       ├── pages/citizen/    # Report form, history, home
│       ├── pages/gov/        # Dashboard, heatmap, analytics, admin
│       ├── components/       # Navbar, RiskBadge, StatCard, ProtectedRoute
│       ├── context/          # AuthContext (JWT session)
│       └── services/api.js   # Axios client
├── docs/API.md               # Full endpoint reference
└── README.md / SETUP.md
```

## Tech stack (as specified)
React, Tailwind, React Router, Axios, Chart.js · Node.js/Express · MySQL · JWT ·
Gemini Vision API (with automatic mock fallback) · Cloudinary (with local-disk fallback) ·
OpenWeather API (optional signal for prediction engine).

## What's fully implemented
- **Auth**: JWT register/login, bcrypt password hashing, role-based access (citizen/officer/admin)
- **Complaint pipeline**: image upload → Gemini Vision classification → fake-image rejection →
  geo-radius duplicate detection ("already reported, +1 support") → ward auto-assignment → DB insert
- **Prediction engine**: explainable heuristic scoring (recent complaint volume, weather, festival
  calendar, population density) → risk level per ward/category, persisted and re-runnable on demand
- **Route optimization**: nearest-neighbour + severity-weighted heuristic across multiple trucks,
  with distance and estimated fuel output
- **Dashboard/analytics**: live counts, high-risk zones, daily/weekly trends, ward resolution rate,
  prediction-accuracy comparison, CSV export
- **Notifications**: DB-backed, generated on submit/status-change; read/unread state
- **Security**: JWT + role guard, bcrypt, helmet, CORS, rate limiting (general + strict on auth),
  file-type/size validated uploads, parameterized SQL throughout, env-based secrets

## Honest scope — what's mocked or simplified (and how to upgrade it)
Building the *entire* spec (live Gemini calls, Google Maps JS SDK, Cloudinary account, deployed
infra on Vercel/Render/Aiven, a trained ML prediction model, push notifications) needs real API
keys, cloud accounts, and infrastructure that can't be provisioned inside this generation step.
Everything below is architected so swapping the real service in is a config change, not a rewrite:

| Feature | In this build | To go to production |
|---|---|---|
| AI Vision | Calls Gemini if `GEMINI_API_KEY` is set; otherwise a deterministic mock classifier so demos still work | Add your Gemini key to `.env` |
| Image storage | Cloudinary if configured; otherwise saves to `backend/uploads` and serves statically | Add Cloudinary credentials to `.env` |
| Maps/Heatmap | Lightweight SVG projection (no external key needed) | Swap the `<svg>` block in `Heatmap.jsx` for the Google Maps JS SDK (`google.maps.visualization.HeatmapLayer`) — call sites and data shape are already documented in that file |
| Prediction model | Transparent weighted heuristic (complaint trend + weather + festivals + density) | Same service/table interface — replace `scoreWard()` internals in `predictionService.js` with a trained model's inference call |
| Weather | OpenWeather if `OPENWEATHER_API_KEY` is set; otherwise `condition: 'unknown'` (score still works, just without the rain signal) | Add key to `.env` |
| Deployment | Not deployed | See `SETUP.md` for Vercel (frontend) / Render (backend) / Aiven (MySQL) steps |

## Verified
- Every backend `.js` file passes `node --check` (no syntax errors)
- `npm run build` succeeds on the frontend with zero errors (Vite + Tailwind + Chart.js)

See `SETUP.md` to run it locally in about 10 minutes, and `docs/API.md` for the full endpoint list.
