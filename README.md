# Sweety Glucose Tracker

Sweety is a personal glucose log with a React + Vite client, an Express API, and a local SQLite database (`node:sqlite`). It helps users record readings and review daily and monthly summaries. It is not a medical device and does not provide diagnosis or treatment advice.

## Requirements

- Node.js 22.5 or newer (uses built-in `node:sqlite`)

## Local development

1. Copy `server/.env.example` to `server/.env`. Replace `JWT_SECRET` with a long, random value, and set `CLIENT_ORIGINS` to the comma-separated browser origins allowed to call the API. (`SQLITE_DB_PATH` defaults to `server/data/sweety.db`, and `server/schema.sql` is applied automatically on startup.)
2. In `server/`, run `npm install`, then `npm run dev`.
3. In `client/`, run `npm install`, copy `.env.example` to `.env`, and set `VITE_API_URL` if the API is not at `http://localhost:5000/api`. Run `npm run dev`.
4. Open the Vite URL printed in the client terminal.

The API is available at `http://localhost:5000`; `GET /health` is a liveness check. Authentication uses a bearer token. A user can register or log in at `/api/auth/register` and `/api/auth/login`, manage their own readings under `/api/readings`, and request summaries with `/api/reports?date=YYYY-MM-DD`. The report date defaults to today.

## Tests and production build

- Run `npm test` from `server/` to execute the Jest/Supertest API integration tests against a local SQLite database.
- Run `npm run lint` and `npm run build` from `client/`.
- In production, set `CLIENT_ORIGINS` to the exact HTTPS origin(s) serving the frontend and configure a strong unique `JWT_SECRET`. Never deploy with the example secrets or commit `.env` files.

## Demo data

Run `npm run seed` from `server/` only against a development database. It deletes and recreates the `demo@sweety.app` account and its sample readings. The demo password is `Demo@1234`; do not use this seeded account in production.

## Notes

### Assumptions
- Dates are stored and compared as `YYYY-MM-DD` strings; future-date validation compares against the server's current local date.
- Each user can log up to 4 readings per day—one for each slot (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`)—enforced by both API validation and a SQLite unique constraint.
- Glucose readings are whole numbers (`INTEGER`) between `40` and `600` mg/dl.
- Authentication uses JWT bearer tokens (`7d` expiry), and all `/api/readings` and `/api/reports` queries are scoped to the logged-in user.

### What I'd improve with more time
- Add pagination (`?page=1&limit=20`) on `GET /api/readings` and a monthly trend chart on the dashboard.
- Add frontend unit/integration tests using React Testing Library for the reading form and report cards.
- Add a `docker-compose.yml` so PostgreSQL, the Express API, and the Vite client start with a single command.
- Support explicit user timezones for "today" checks and daily report boundaries.
