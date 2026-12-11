# 🎟️ Ticketly — Event Ticket Booking System

A full-stack event ticket booking app built as the **Incubyte TDD Kata**. Users browse and search upcoming concerts, conferences, sports and theatre events, book tickets and cancel bookings; admins manage events and seat inventory.

| Layer | Stack |
|---|---|
| Backend | Node.js · TypeScript · Express 5 · SQLite (`better-sqlite3`, file-backed) · JWT · bcrypt · Zod |
| Frontend | React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router |
| Tests | Jest + Supertest (API) · Vitest + Testing Library (UI) |

![Events dashboard](docs/screenshots/02-events.png)

---

## Features

**Users**
- Register / log in (JWT, 7-day expiry; passwords hashed with bcrypt)
- Dashboard of upcoming events, soonest first
- Search & filter by name, venue, category, date range and price range (debounced)
- Book 1…N tickets with a live total; the **Book** button is disabled when an event is sold out or has started
- **My Bookings**: confirmed/cancelled history with a **Cancel** button only on bookings that can still be cancelled

**Admins**
- Create, edit and delete events
- Add seats to an event
- Quick stats: upcoming events, seats on sale, sold-out count

## Business rules (all enforced server-side and covered by tests)

| Rule | Behaviour |
|---|---|
| Unique event code | Create/update with an existing code (case-insensitive) → `409` with a clear message |
| Ticket count | Must be a whole number ≥ 1 and ≤ seats available → otherwise `400`, seats unchanged |
| No past events | Booking an event whose start time has passed → `400` |
| Booking record | Stores user, event, tickets, **total price snapshotted at booking time**, booked-at timestamp and status |
| Cancellation | Owner only (`403` otherwise), only before the event starts (`400`), never twice (`409`); returns tickets to the event |
| Concurrency | Seats are reserved with a conditional `UPDATE … WHERE seats_available >= ?` inside a transaction, so seats can never go negative |

## API

All routes except `/api/auth/*` and `/api/health` require `Authorization: Bearer <token>`.

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/api/events` | User | Upcoming events, soonest first |
| GET | `/api/events/search` | User | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Partial update |
| DELETE | `/api/events/:id` | Admin | Delete event (and its bookings) |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | Logged-in user's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking |

Event shape: `{ id, code, name, venue, category: "concert" | "conference" | "sports" | "theatre", dateTime (ISO UTC), ticketPrice, seatsAvailable }`. Errors are always `{ "error": "message" }`.

## Architecture

```
backend/src
├── app.ts              # composition root: repositories → services → routes
├── config.ts / index.ts / seed.ts
├── db/database.ts      # SQLite schema (users, events, bookings)
├── domain/rules.ts     # pure rules: hasStarted, roundMoney
├── repositories/       # SQL only (User, Event, Booking)
├── services/           # business rules (Auth, Event, Booking)
├── routes/             # thin HTTP layer
├── middleware/         # requireAuth, requireAdmin, error handler
└── validation/         # Zod schemas → 400s with field names
frontend/src
├── api/                # typed fetch client
├── context/            # AuthContext, ToastContext
├── lib/eventRules.ts   # UI mirror of booking/cancel rules
├── components/         # EventCard, BookingDialog, EventFilters, EventForm, Modal…
└── pages/              # Auth, Events, MyBookings, Admin
```

Design choices: services depend on repositories and an injected `Clock`, so time-based rules (past events, cancellation cut-off) are tested deterministically; the user's role is reloaded from the DB on each request so promotions/demotions take effect immediately; registration can never create an admin.

---

## Running locally

**Prerequisites:** Node.js 20+ and npm.

### 1. Backend (port 4000)

```bash
cd backend
npm install
cp .env.example .env      # optional – sensible defaults are built in
npm run seed              # creates demo accounts + 8 sample events
npm run dev
```

The SQLite database file is created at `backend/data/ticketly.db`.

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` to the backend. To point at a deployed API instead, set `VITE_API_URL`.

### Demo accounts (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ticketly.dev` | `Admin@123` |
| User | `user@ticketly.dev` | `User@123` |

To make any other account an admin: `sqlite3 backend/data/ticketly.db "UPDATE users SET role='admin' WHERE email='you@example.com';"`

### Tests

```bash
cd backend  && npm test            # or: npm run test:coverage
cd frontend && npm test
```

### Production build

```bash
cd backend  && npm run build && JWT_SECRET=<secret> npm start
cd frontend && npm run build       # static files in frontend/dist
```

---

## Test report

**95 tests, all passing** — 78 backend (≈99% line coverage) and 17 frontend. Full case-by-case report: [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md).

| Suite | Tests | Result |
|---|---|---|
| Backend — auth, events, search, bookings, cancellation, domain rules, app errors | 78 | ✅ all pass |
| Frontend — booking rules, EventCard, BookingDialog | 17 | ✅ all pass |

The commit history follows **Red → Green → Refactor**: each feature starts with a `test: … (red)` commit containing failing specs, followed by a `feat: … (green)` commit, with `refactor:` commits that keep the suite green.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Booking dialog](docs/screenshots/03-booking-dialog.png) |
| Login | Booking dialog with live total |
| ![Search](docs/screenshots/04-search-filters.png) | ![My bookings](docs/screenshots/05-my-bookings.png) |
| Search & filters | My Bookings with cancel |
| ![Admin](docs/screenshots/06-admin.png) | ![New event](docs/screenshots/07-admin-new-event.png) |
| Admin console | Create event form |

<img src="docs/screenshots/08-mobile-events.png" width="260" alt="Mobile view" />

---

## My AI Usage

### Tools used
- **Claude (Anthropic) — Claude Opus, via the Claude app's agent workspace.** This was the only AI tool used.

### How I used it
- I gave Claude the full assessment PDF and asked it to build the project end to end for me, following the brief's TDD and AI-transparency rules.
- Claude planned the architecture (repository → service → route layers, injected clock, Zod validation), then wrote the **failing tests first** for each feature (auth, events, search, bookings, cancellation), committed them, and then wrote the implementation to make them pass — which is the Red-Green-Refactor sequence visible in the git log.
- It generated the React/Tailwind frontend (ticket-style event cards, booking dialog, search filters, My Bookings, admin console), ran the app in a headless browser, and captured the screenshots in `docs/screenshots/`.
- It debugged tooling issues along the way (TypeScript 7 being incompatible with ts-jest → pinned TS 5; Tailwind v4 needing `@utility` instead of `@layer components` for `@apply`-able classes).
- It produced the test report and this README.
- **Every commit** carries `Co-authored-by: Claude <noreply@anthropic.com>` because AI was involved in all of them.
- The complete, unedited chat history is in [`prompts/`](prompts/).

### Reflection
AI dramatically compressed the time from brief to working, tested software: the scaffolding, boilerplate and the long tail of edge-case tests (forged tokens, ticket counts like `1.5` or `"2"`, double cancellation, price changes after booking) were produced in minutes. The value of TDD increased rather than decreased with AI — the tests are the precise, executable statement of the business rules, which makes AI-written code verifiable instead of something to trust blindly. The trade-off is that understanding has to be earned deliberately: I have gone through the code, the tests and the design decisions above so that I can explain and extend every part of it in the interview, and I treat the AI as a fast pair programmer whose output I am fully responsible for.
