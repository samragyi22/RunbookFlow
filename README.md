# RunbookFlow

## Description

RunbookFlow is a small MERN application for incident response. It lets an on-call engineer store operational runbooks (ordered checklists of remediation steps) and then **execute** them as tracked runs. Each run snapshots the runbook's steps, records how long every step took, who resolved it, whether it was completed or skipped, and any note the responder leaves behind.

The result is a lightweight audit trail: after an incident you can see exactly what was done, in what order, how long it took, and where responders commonly skip a step.

## Problem

During an incident, remediation is often tribal knowledge scattered across wiki pages, Slack pins and people's heads. When a system breaks at 3 a.m.:

- Responders don't know the correct order of actions, so they improvise under pressure.
- There is no record of what was actually executed, making postmortems hard.
- Recurring steps get skipped silently, so preventive fixes are never identified.

RunbookFlow turns that knowledge into an executable checklist and records each execution, so procedures are followed consistently and hindsight is built in.

## Features

- **Auth**: register / login with JWT (bcrypt-hashed passwords), protected routes and a persisted session.
- **Runbook CRUD**: create, read, update, delete and duplicate runbooks, each with a title, description, severity, tags and one or more ordered steps.
- **Steps with commands**: every step can carry instructions and a copy-to-clipboard shell command (`kubectl`, `psql`, etc.).
- **Execute a run**: start a run from any runbook; the runbook's steps are snapshotted into the run at that moment.
- **Step timing & ordering**: steps must be resolved in order; a step can be marked `done` or `skipped`; per-step and total durations are recorded in whole seconds.
- **Run guardrails**: 409 responses for resolving out of order, resolving a step twice, or modifying a completed/aborted run; completing is blocked while steps are still pending.
- **Run history**: paginated list of your runs with status, timing and step counts, plus filters (runbook, status, date range).
- **Per-runbook stats**: aggregated run count, completion count, average duration (completed runs only), slowest step and most-skipped step.
- **Ownership isolation**: all runbook and run data is scoped to the signed-in user.

## Tech Stack

**Backend** — Node.js, Express 4, MongoDB with Mongoose 8, JWT (`jsonwebtoken`) + `bcryptjs`, `express-validator` for input validation, `helmet`, `cors`, `morgan`, `express-rate-limit`, `dotenv`.

**Frontend** — React 18, Vite 5, `react-router-dom` 6, `axios`, Recharts, plain CSS (no UI framework).

**Tooling** — ES modules throughout (`"type": "module"`), `nodemon` for the API dev server, Node's built-in test runner (`node --test`) for the backend tests.

## Architecture

The server follows a strict layered flow:

```
HTTP request
  → route (path + express-validator rules + auth middleware)
    → controller (thin: parses request, calls service, shapes { success, data } response)
      → service (business logic, ownership checks, Mongoose queries / aggregation)
        → model (Mongoose schema, validation, indexes)
```

- **Middleware**: `protect` (JWT auth), `validate` (express-validator results), `notFound` and a central `errorHandler` that converts thrown `ApiError`s into `{ success: false, message, errors? }`.
- **Errors**: services throw typed errors via the `ApiError` helper (`notFound`, `conflict`, `unauthorized`, `badRequest`); `asyncHandler` forwards async rejections to the error handler.
- **Ownership**: every runbook/run query is scoped by the authenticated user id (`createdBy` / `startedBy`), so another user's resource is indistinguishable from a missing one (404).
- **Snapshots vs live references**: a run stores a *snapshot* of the runbook's steps rather than re-reading the runbook. Editing or deleting a runbook later never rewrites the history of runs that already happened.
- **Response shapes**: success is always `{ success: true, data }` (list endpoints add a `pagination` object); errors are `{ success: false, message, errors? }`.

The client is a thin SPA: `axios` instance with a JWT request interceptor, an `AuthContext` for the session, `ProtectedRoute` for guarded pages, and page components that call the API modules under `client/src/api/`.

## Folder Structure

```
RunbookFlow/
├── client/                     # React + Vite SPA
│   ├── src/
│   │   ├── api/                # axios instance + per-resource API modules
│   │   ├── components/         # shared UI (Navbar, badges, ProgressBar, StatsPanel, ...)
│   │   ├── context/            # AuthContext
│   │   ├── hooks/              # useAuth, useElapsed
│   │   ├── pages/              # Login, Register, Runbooks, RunbookForm, Run* pages
│   │   ├── utils/              # format helpers (dates, durations, pluralization), clipboard
│   │   ├── App.jsx             # routes
│   │   └── main.jsx
│   ├── .env.example
│   └── vite.config.js          # dev server port + /api proxy
└── server/                     # Express API
    ├── scripts/seed.js         # demo data seeder
    ├── src/
    │   ├── config/             # env loading, db connection
    │   ├── controllers/        # thin request handlers
    │   ├── middleware/         # auth, validate, errorHandler, notFound
    │   ├── models/             # User, Runbook, Run
    │   ├── routes/             # auth, runbook, run routers
    │   ├── services/           # business logic + aggregation
    │   ├── utils/              # ApiError, asyncHandler
    │   ├── app.js              # express app wiring
    │   └── server.js           # bootstrap (connect DB, listen)
    ├── test/                   # node --test suites
    └── .env.example
```

## Setup

**Prerequisites**

- Node.js 18+ and npm
- A MongoDB instance — local (`mongodb://127.0.0.1:27017`) or a connection string (e.g. MongoDB Atlas)

**1. Backend**

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and set at minimum `MONGODB_URI` and a strong `JWT_SECRET`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/runbookflow
JWT_SECRET=some-long-random-secret
CORS_ORIGIN=http://localhost:5173
```

**2. Frontend**

```bash
cd client
npm install
cp .env.example .env
```

`VITE_API_URL` is optional in development: when it is unset the client calls the relative `/api` path, which the Vite dev server proxies to the API (see `vite.config.js`).

## Running

Start the API (port `PORT`, default `5000`):

```bash
cd server
npm run dev      # nodemon, auto-reload
# or: npm start  # plain node
```

Start the client (Vite dev server):

```bash
cd client
npm run dev
```

Open the client URL printed by Vite (default `http://localhost:5173`) and sign in.

> **Port note:** in this workspace the API runs on `5050` and the client on `5174` because other local projects occupy the defaults. If you change the API port, update the proxy `target` in [client/vite.config.js](client/vite.config.js) to match, and keep `CORS_ORIGIN` in `server/.env` in sync with the client port.

**Seeding demo data**

```bash
cd server
npm run seed
```

This creates a demo user, three example runbooks and several completed runs. It is safe to re-run — it clears the demo user's existing runs, runbooks and account first, then recreates them.

- **Email:** `demo@runbookflow.dev`
- **Password:** `Demo@1234`

**Production build (client)**

```bash
cd client
npm run build    # outputs to client/dist
npm run preview  # serve the built bundle locally
```

## Testing

The backend ships with Node's built-in test runner:

```bash
cd server
npm test         # runs node --test test/
```

The suites cover the run service logic (snapshot creation, step resolution and timing rules) and the ownership/timing behaviour of the run endpoints.

## API Table

All routes are prefixed with `/api`. Success responses are `{ success: true, data }`; errors are `{ success: false, message, errors? }`. "Bearer" means a valid `Authorization: Bearer <token>` header is required; runbook and run resources are scoped to the authenticated user.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Liveness check (`{ status, uptime }`) |
| POST | `/auth/register` | Public | Create an account; returns the user and a JWT |
| POST | `/auth/login` | Public | Authenticate; returns the user and a JWT |
| GET | `/auth/me` | Bearer | Return the current user |
| GET | `/runbooks` | Bearer | List your runbooks (supports `page`, `limit`, `severity`, `search`, `tag`) |
| POST | `/runbooks` | Bearer | Create a runbook (title, description, severity, tags, steps) |
| GET | `/runbooks/:id` | Bearer | Get one of your runbooks |
| PUT | `/runbooks/:id` | Bearer | Update one of your runbooks |
| DELETE | `/runbooks/:id` | Bearer | Delete one of your runbooks |
| POST | `/runbooks/:id/duplicate` | Bearer | Duplicate one of your runbooks |
| GET | `/runbooks/:id/stats` | Bearer | Aggregated run stats for one of your runbooks |
| POST | `/runs` | Bearer | Start a run from one of your runbooks (`{ runbookId }`) |
| GET | `/runs` | Bearer | List your runs (`runbook`, `status`, `from`, `to`, `page`, `limit`) |
| GET | `/runs/:id` | Bearer | Get one of your runs |
| PATCH | `/runs/:id/steps/:order` | Bearer | Resolve a step in order (`{ status: done\|skipped, note? }`) |
| PATCH | `/runs/:id/complete` | Bearer | Complete a run once all steps are resolved |
| PATCH | `/runs/:id/abort` | Bearer | Abort an in-progress run |

`GET /runbooks/:id/stats` returns:

```json
{
  "success": true,
  "data": {
    "totalRuns": 5,
    "completedRuns": 4,
    "avgDurationSec": 412,
    "slowestStep": { "order": 3, "title": "Inspect API error logs", "avgDurationSec": 180 },
    "mostSkippedStep": { "order": 5, "title": "Verify upstream dependencies", "skipCount": 2 }
  }
}
```

`avgDurationSec` averages completed runs only. `slowestStep` and `mostSkippedStep` are `null` when there is no data (e.g. a runbook that has never been run).

## Screenshots

![Runbooks list](docs/screenshots/runbooks-list.png)
Runbooks list with severity badges, tags and per-runbook run stats

![Live run](docs/screenshots/live-run.png)
Live run page with running timers, highlighted current step, notes, Done/Skip and copy-to-clipboard commands

![Run history](docs/screenshots/run-history.png)
Run history with filters, status badges and durations

![Run summary](docs/screenshots/run-summary.png)
Run summary with per-step duration chart and step timeline (slowest step highlighted)

## Known Limitations

- **Single-user scope**: runbooks and runs are private to their owner — there is no team sharing, roles or visibility.
- **No live collaboration**: only one responder edits a run at a time; there is no locking or real-time sync.
- **Timing is wall-clock and server-side**: durations are computed from server timestamps, so clock skew between the client and server is not accounted for.
- **No pagination cursor / deep filters** on the run stats aggregation — it aggregates a runbook's whole run history.
- **Auth tokens live in `localStorage`** (fine for this exercise; cookie-based or refresh-token flows would be next).
- **No email verification, password reset, or account recovery.**
- **No automated frontend tests** — the test suite covers the backend only.
- **Seed data is for local demo only** and uses a well-known password.

## AI Development Experience

This project was built with two AI collaborators and a human reviewer in the loop. The work was split so each tool played to its strengths, and every AI output was read and verified before it was accepted.

**Trae** built the foundation and most of the application: the MERN scaffold and layered architecture (routes → controllers → services → models), authentication and JWT middleware, the `User` and `Runbook` models, runbook CRUD, the entire React frontend (routing, auth context, all pages and components), the per-runbook stats endpoint (a MongoDB aggregation over the `Run` collection), the demo seed script, and this README scaffolding.

**Code0** built the run-execution core and its tests:

- **Task 1 — the `Run` model.** Code0 explored the existing models first and produced `Run.js` with the same conventions (timestamps, validation messages, `_id: false` subdocuments), the indexes and the snapshot design. The output matched the spec, so nothing had to change.
- **Task 2 — the run endpoints** (`run.service.js`, `run.controller.js`, `run.routes.js`): start, list, get, resolve step, complete and abort, with the timing rules factored into small pure helpers and 409 guards for out-of-order / double-resolve / finished runs.
- **The tests** covering the run service and the endpoint timing/ownership behaviour.

Code0 task captures:

| Run model | Run endpoints | Timing helpers |
| --- | --- | --- |
| ![Run model prompt](docs/screenshots/Task1-1.png) | ![Code0 summary](docs/screenshots/Task1-2.png) | ![Generated Run.js](docs/screenshots/Task1-3.png) |

| Prompt | Code0 exploration | Timing helpers in run.service.js |
| --- | --- | --- |
| ![Prompt](docs/screenshots/Task2-1.png) | ![Code0 exploration](docs/screenshots/Task2-2.png) | ![Timing helpers](docs/screenshots/Task2-3.png) |

The most valuable moment was a bug the human caught in review, not the AI: Code0's `startRun` loaded the runbook **without an ownership check**, so any signed-in user could start a run from another user's runbook. It was spotted in Code0's own summary, then fixed by scoping the query with `createdBy` and returning a 404 (so a runbook you don't own is indistinguishable from one that doesn't exist), with a regression test added alongside.

The honest takeaway: the AI generated the bulk of the code quickly and followed the established conventions well, but human review was what kept the security boundary intact. Splitting the build by area — foundation and frontend on one tool, the run engine and tests on another — kept each tool working within a consistent style while making it easy to see exactly what each one was responsible for.
