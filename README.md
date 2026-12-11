# Sweety Glucose Tracker

Sweety is a personal glucose log with a React + Vite client, an Express API, and PostgreSQL. It helps users record readings and review daily and monthly summaries. It is not a medical device and does not provide diagnosis or treatment advice.

## Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer

## Local development

1. Create a PostgreSQL database named `sweety` and apply `server/schema.sql`.
2. Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` to your PostgreSQL connection string and replace `JWT_SECRET` with a long, random value. Set `CLIENT_ORIGINS` to the comma-separated browser origins allowed to call the API.
3. In `server/`, run `npm install`, then `npm run dev`.
4. In `client/`, run `npm install`, copy `.env.example` to `.env`, and set `VITE_API_URL` if the API is not at `http://localhost:5000/api`. Run `npm run dev`.
5. Open the Vite URL printed in the client terminal.

The API is available at `http://localhost:5000`; `GET /health` is a liveness check. Authentication uses a bearer token. A user can register or log in at `/api/auth/register` and `/api/auth/login`, manage their own readings under `/api/readings`, and request summaries with `/api/reports?date=YYYY-MM-DD`. The report date defaults to today.

## Tests and production build

- Run `npm test` from `server/` to execute the Jest/Supertest API integration tests. They require a reachable PostgreSQL database configured by `DATABASE_URL`.
- Run `npm run lint` and `npm run build` from `client/`.
- In production, set `CLIENT_ORIGINS` to the exact HTTPS origin(s) serving the frontend, configure a strong unique `JWT_SECRET`, and use a managed PostgreSQL instance with backups. Never deploy with the example secrets or commit `.env` files.

## Demo data

Run `npm run seed` from `server/` only against a development database. It deletes and recreates the `demo@sweety.app` account and its sample readings. The demo password is `Demo@1234`; do not use this seeded account in production.
