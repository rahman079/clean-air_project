# Setup Guide

## Prerequisites
- Node.js 18+
- MySQL 8+ (local install, or a free Aiven MySQL instance)

## 1. Database
```bash
cd backend
cp .env.example .env
# edit .env with your MySQL credentials (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)
```
Create the schema and demo data:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```
> The seed file's password hash is a placeholder. Easiest path: skip the seeded users and just
> register fresh accounts through `POST /api/auth/register` (citizen) — for officer/admin accounts,
> insert directly or promote a user's `role` column via SQL for the demo.

## 2. Backend
```bash
cd backend
npm install
npm run dev        # nodemon, http://localhost:5000
```
Health check: `GET http://localhost:5000/health`

Optional keys in `.env` (the app runs without them, using mock/fallback behavior — see README):
- `GEMINI_API_KEY` — real AI image classification (Google AI Studio, free tier available)
- `CLOUDINARY_*` — cloud image hosting (otherwise images save to `backend/uploads`)
- `OPENWEATHER_API_KEY` — real weather signal for the prediction engine

## 3. Frontend
```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```
Create `frontend/.env` if your API isn't on the default port:
```
VITE_API_URL=http://localhost:5000/api
```

## 4. Try it
1. Register a citizen account at `/register`.
2. Go to "Report an issue", upload a photo (any photo works with the mock classifier), allow GPS.
3. To see the government side: register a second account, then in MySQL run
   `UPDATE users SET role='admin' WHERE email='you@example.com';` and log back in.
4. On the Dashboard, click **Run prediction engine** to populate the heatmap and risk panel.

## Deployment (production)
- **Frontend → Vercel**: `vercel deploy` from `frontend/`, set `VITE_API_URL` to your backend URL.
- **Backend → Render**: new Web Service pointing at `backend/`, build `npm install`, start `npm start`,
  set all `.env` values as environment variables.
- **Database → Aiven MySQL**: create a service, run `schema.sql` via the Aiven console or `mysql` CLI
  against the provided connection string, set `DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`/`DB_SSL=true`.

## Testing
No automated test suite is included (out of scope for this pass). Recommended next step:
`supertest` + `jest` against the Express routes using a disposable test database, and React Testing
Library for the frontend forms (`ComplaintForm`, `Login`, `Register`).
