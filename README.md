# EventCert 2.0

EventCert 2.0 is a multi-tenant web application for managing events, participant registrations, attendance, digital certificate issuance, and public certificate verification.

## Overview

EventCert is designed for organizations that run trainings, seminars, workshops, or similar events and need a single workflow from event publication to certificate verification. The product separates organization-owned data by tenant and supports two explicit frontend modes: an interactive demo mode and an API-connected mode.

**Project status:** Active development. The V2 PostgreSQL/Laravel foundation and core workflows are implemented and verified locally; production deployment, final hosting topology, and any remaining acceptance checks still require verification.

## Main Features

- **Event management**: create, publish, and manage event details, schedules, registration windows, capacity, and status.
- **Public registration**: public event listing and registration flow with validation, duplicate prevention, and registration confirmation.
- **Attendance tracking**: manual and QR-based check-in with distinct outcomes for invalid, expired, revoked, wrong-event, duplicate, and ineligible cases.
- **Digital certificates**: eligibility checks, idempotent issuance, revocation with reason, and PDF certificate download.
- **Public verification**: certificate verification by code with minimal public information.
- **Multi-tenant workspace**: organization-scoped data access and role-aware workspace behavior.
- **Dual frontend modes**:
  - **Try Interactive Demo**: runs in Demo Mode (`VITE_APP_MODE=demo`) with fictional browser-stored data, no login, and no Laravel backend requests.
  - **Explore Live Application**: runs in API Mode (`VITE_APP_MODE=api`) connected to the Laravel API and PostgreSQL. Demo credentials are only shared after they are created and verified.

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router
- Axios
- `qrcode` and `qr-scanner` for QR generation/scanning
- `pdf-lib` for browser-side demo certificate PDF generation
- Playwright and ESLint for browser testing and linting

### Backend
- PHP 8.2+ (local baseline verified on PHP 8.4)
- Laravel 12
- Laravel Sanctum (stateful SPA cookie authentication for the V2 API)
- PostgreSQL
- PHPUnit

## Repository Structure

```text
EventCert/
├── frontend/   # React + TypeScript application
├── backend/    # Laravel API application
├── README.md
├── AGENTS.md
├── PRD.md
└── SKILLS.md
```

## Local Setup

### Prerequisites

- Node.js and npm
- PHP and Composer
- PostgreSQL

### Backend

Run from `backend/`:

```bash
composer install
cp .env.example .env
php artisan key:generate
```

Configure PostgreSQL values in `backend/.env` (do not commit real credentials). Then:

```bash
php artisan migrate
php artisan serve
```

The local API health endpoint is `GET /api/v1/health`.

Important:
- Do not run destructive database commands (`migrate:fresh`, `db:wipe`, `migrate:refresh`) against a development database without explicit approval and a verified target.
- The V2 application database is PostgreSQL. Test configuration uses the dedicated `eventcert_test` database.

### Frontend

Run from `frontend/`:

```bash
npm install
cp .env.example .env
npm run dev
```

#### Demo Mode (no backend required)

```dotenv
VITE_APP_MODE=demo
```

Demo Mode uses local mock/demo services and browser storage only. It must not send requests to the Laravel API.

#### API Mode (Laravel + PostgreSQL)

```dotenv
VITE_APP_MODE=api
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

API Mode uses the real Laravel API and does not fall back to demo data. For local Sanctum SPA authentication, `backend/.env` must allow the frontend origin via `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS`, and the browser/API hostnames must match.

Optional landing-page cross-links (for separate deployments):

```dotenv
VITE_DEMO_APP_URL=
VITE_LIVE_APP_URL=
```

`VITE_*` values are embedded in the frontend build and are public. Do not place secrets in frontend environment variables.

## Quality Checks

Frontend (`frontend/`):

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

Backend (`backend/`):

```bash
php artisan test
php artisan route:list --path=api
```

Run tests against `eventcert_test` (never the development database). Playwright real-API integration tests are opt-in and require a prepared `eventcert_test` fixture; see `frontend/README.md` for the exact commands.

## Security and Data Notes

- Never commit `.env` files, credentials, tokens, or private keys.
- Use fictional data for demos and fixtures; do not expose real participant data.
- Public verification responses expose only the minimum data needed to verify a certificate.
- Authorization is enforced by the Laravel backend; frontend route guards are not sufficient on their own.

## Documentation

- `README.md` — project overview and setup
- `frontend/README.md` — frontend-specific setup and test notes
- `AGENTS.md` — repository working rules
- `PRD.md` — product requirements
- `SKILLS.md` — implementation standards
