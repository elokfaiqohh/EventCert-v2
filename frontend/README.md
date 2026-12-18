# EventCert frontend

React, TypeScript, and Vite frontend for EventCert 2.0. The application
selects one service adapter at startup. Demo data and API data are kept in
separate adapters; API mode never falls back to demo fixtures.

## Local development

Install dependencies with `npm install`, then run `npm run dev`.

For the static demo, configure:

```dotenv
VITE_APP_MODE=demo
```

Demo mode uses fictional fixtures and browser storage. Its service adapter
does not import the API adapter or send HTTP requests, so the Laravel server
can be stopped. Browser storage can be reset from the workspace sidebar.

For local API development, configure:

```dotenv
VITE_APP_MODE=api
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

`VITE_API_BASE_URL` may be an absolute URL or a same-origin relative path,
such as `/api/v1`. It is read at frontend build time, so static hosting must
build with the intended API URL. Keep it free of credentials and secrets;
all `VITE_` values are public. An empty API base URL is an explicit
configuration error in API mode.

The API adapter covers the Laravel V2 endpoints, including Sanctum SPA
cookie authentication (`GET /sanctum/csrf-cookie`, then `/auth/login`,
`/auth/me`, and `/auth/logout` with credentials and CSRF headers). API mode
reports request/configuration errors and authorization failures explicitly; it
never switches to demo data. Real-browser integration with Laravel and
PostgreSQL is covered by an opt-in Playwright spec; production topology and
deployment configuration remain undecided.

## Public event registration

The public routes are `/events`, `/events/:slug`,
`/events/:slug/register`, and `/registration/confirmation/:registrationCode`.
They use the shared `PublicRegistrationService` contract. Demo mode reads and
writes the established `eventcert.demo.v1` browser store, including capacity,
normalized duplicate email checks, and an opaque registration receipt code.
Only published events inside their registration window and with remaining
capacity appear in the public list. Cancelled registrations do not occupy
capacity; a repeat registration reactivates the prior record rather than
creating a second event/participant pair.

In API mode the corresponding Laravel V2 routes are implemented under the
configured API base URL: `GET /public/events`, `GET /public/events/{slug}`,
`POST /public/events/{slug}/registrations`, and
`GET /public/registrations/{registrationCode}`. The backend validates input,
enforces capacity and duplicate prevention transactionally, and returns the
same normalized error codes. An unavailable or failing endpoint is reported
explicitly; API mode never uses demo data as a fallback. The API path does not
call legacy `POST /api/peserta/daftar`. The registration code is a receipt
reference and bearer secret for retrieving the confirmation; responses return
only its associated receipt.

## QR check-in and attendance

The QR payload is exactly an opaque UUID v4 check-in token. It is separate
from the public registration receipt code and contains no participant or
event data. Demo registration creates a fresh token, associates it with the
registration (and therefore its event), sets expiry to `event.endsAt`, and
keeps `checkInTokenRevokedAt` for revocation. Re-registering a cancelled
registration rotates its token. Cancelled, waitlisted, revoked, expired,
wrong-event, invalid, and already checked-in cases are distinct service
outcomes. A successful scan writes an attendance record with organization,
event, registration, timestamp, and `qr` or `manual` method. The version 1
demo store is upgraded in place to version 2 and existing check-in timestamps
are retained as manual attendance history.

QR images are generated locally in the browser with `qrcode`; the camera and
image decoder use `qr-scanner`. The scanner requests camera permission after
the organizer starts it, prefers the environment-facing camera, stops on
decode and route exit, and reports secure-context, permission, and missing
camera errors. The image-file option uses the real QR decoder and supports
devices where camera access is unavailable. Manual entry accepts the
registration receipt code; it is never encoded in the QR. Camera access
requires HTTPS or localhost. Demo scanning/decoding remains local and makes
no backend request.

Laravel V2 implements the attendance contract through these endpoints:

- `GET /organizations/{organization}/registrations/{registration}/check-in-credential`
- `POST /organizations/{organization}/events/{event}/attendance/check-in`
  with only a check-in token and method.
- `POST /organizations/{organization}/events/{event}/attendance/manual-check-in`
  with a registration receipt code.
- `GET /organizations/{organization}/events/{event}/attendance`

Check-in tokens are opaque UUID values stored on the registration with expiry
and revocation fields. The backend validates event/registration relationships,
registration eligibility, token status, tenant authorization, and duplicate
check-in transactionally. Attendance rows are unique per registration. These
contracts use only the V2 namespace and do not target legacy attendance
routes.

## Certificate issuance and verification

Demo certificates use the shared `CertificateService`. Eligibility is enforced
by the adapter and requires a `registered` registration, a matching attendance
record, a `completed` event, and consistent event/organization relationships.
Issuance is idempotent for an already-issued registration; revoked records stay
retained and cannot be reissued. Revocation requires a reason and stores its
timestamp. Demo issuance and revocation use the persistent browser demo store.

The preview and downloaded PDF are rendered from the same normalized template
data and SVG artwork. The browser creates a one-page A4 landscape PDF without
Laravel or an HTTP request. Public verification returns participant name, event,
organizer, certificate number, issue date, and issued/revoked status only; it
does not return contact data, registration codes, tenant IDs, or revocation
reasons. Verification codes are random UUID-based opaque values. This prevents
practical guessing but is not a replacement for server-side rate limiting on a
public API.

The API adapter uses these implemented Laravel V2 routes (all paths are
relative to the configured API base URL):

- `GET /organizations/{organization}/certificates/eligibility`
- `GET /organizations/{organization}/certificates?search=...`
- `GET /organizations/{organization}/certificates/{certificate}`
- `POST /organizations/{organization}/registrations/{registration}/certificate`
- `POST /organizations/{organization}/certificates/{certificate}/revoke` with
  `{ "reason": "..." }`
- `GET /organizations/{organization}/certificates/{certificate}/pdf` returning
  `application/pdf`
- `GET /public/certificates/verify?code=...` returning the minimal public
  verification response

Laravel enforces tenant authorization, atomic/idempotent issuance, event and
attendance consistency checks, unique constraints, public verification rate
limiting, and private API PDF authorization for these routes. API mode does
not read demo fixtures or generate a browser demo PDF as a fallback for a
failed API request. `pdf-lib` is a runtime dependency for demo browser PDF
creation; `pdfjs-dist` is development-only and parses a downloaded PDF in
Playwright E2E tests.

## Deployment topology options

Production topology has not been selected. Do not copy either option into
production configuration until the domains, hosting, TLS, and login flow
are decided.

### Same site or related subdomains

For a frontend and Laravel API on the same site (or compatible subdomains),
prefer Sanctum SPA cookie authentication after verifying the exact host
relationship. Configure Laravel's stateful domains, session cookie domain,
HTTPS/security flags, frontend CSRF bootstrap, and credentialed CORS from the
actual deployed hostnames. A same-origin relative `VITE_API_BASE_URL` can
avoid embedding a backend hostname when a reverse proxy exposes `/api`.

### Separate frontend and backend domains

For unrelated domains, first confirm that the browser and hosting setup can
support the required cross-site cookies and CSRF flow. Configure an exact
frontend origin allowlist, credentialed CORS, cookie `SameSite`/`Secure`
behavior, and Sanctum stateful-domain behavior from real domains and HTTPS
requirements. If browser cookie restrictions make this topology unsuitable,
evaluate another Sanctum-supported design before implementation. Do not
silently revive the legacy JWT flow or store long-lived tokens in
`localStorage` as a shortcut.

Laravel V2 API authentication uses Sanctum stateful SPA cookies and CSRF, not
personal-access tokens or the legacy JWT flow. Before production deployment,
choose the actual topology and review credentialed CORS, stateful domains, CSRF,
and cookie domain/`SameSite`/`Secure` settings against it. No production CORS,
cookie-domain, or session-domain values are defined by this repository yet.

## Available checks

- `npm run typecheck` runs TypeScript checks.
- `npm run lint` runs ESLint.
- `npm run build` typechecks and creates the Vite production bundle.
- `npm run test:e2e` runs the Playwright browser suite in an installed
  Chromium-based browser. Start the frontend first with
  `npm run dev -- --host 127.0.0.1 --port 4173`; point
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE` at a browser executable if it is not at
  the configured Windows Edge path. The suite uses port 4173 and validates
  demo navigation, event create/edit persistence, public registration,
  QR image decoding and download, QR/manual attendance, eligibility and
  duplicate checks, attendance persistence, camera failure fallbacks,
  validation, publication/window/capacity rules, organizer visibility,
  responsive layout, browser console, and absence of API adapter/XHR/fetch
  requests. Camera-device tests use permission/device failure simulations;
  physical camera hardware is not claimed as tested.
  The API failure/isolation check is opt-in. Build with `VITE_APP_MODE=api`
  and an unavailable API base URL such as
  `http://127.0.0.1:5999/api/v1`, serve the build on port 4174, then set
  `API_MODE_ORIGIN=http://127.0.0.1:4174` and run
  `node ./node_modules/@playwright/test/cli.js test e2e/api-isolation.spec.ts`.
  Port 5999 is intentionally unavailable; this test confirms API mode keeps
  its adapter, reports unavailable APIs, preserves demo storage, and does not
  fall back to demo fixtures.

  Real Laravel integration is also opt-in via
  `e2e/api-integration.spec.ts`. Prepare the deterministic fixture strictly
  on `eventcert_test` from `backend/` using:
  `DB_DATABASE=eventcert_test php artisan eventcert:prepare-integration-fixture`
  (this command aborts if the database is not `eventcert_test`).
  Then run Laravel against `eventcert_test` (never the development database),
  serve an API-mode build on the chosen frontend origin, and provide
  `API_E2E_ORIGIN`, `API_E2E_API_URL`, `API_E2E_EMAIL`, and
  `API_E2E_PASSWORD` at test time. The spec expects the integration test
  fixture (organization `integration-org`, open and completed events, and a
  completed attendance record) and covers login, QR check-in, certificate PDF,
  revocation, and public verification. Keep credentials out of source files
  and reports.
