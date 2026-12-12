# FINAL PROJECT REPORT
## Incubyte — Event Ticket Booking System

**Report date:** 12 December 2026
**Repository:** `C:\Users\aayus\OneDrive\Desktop\event`
**Remote:** `https://github.com/Aayush5154/Event-Management.git`
**Branch:** `main` - 34 commits audited, including the documentation and deployment commits;
**fully pushed to `origin/main`**

All numbers in this report come from commands run against this repository on
the report date. No coverage or test figure is copied from memory.

---

## Addendum — final audit and UI pass (11 December 2026, later the same day)

After this report was written, the project received a light-theme UI redesign and
a requirements audit. The current state is:

- The UI is an ivory "ticket office" theme with bundled photography under
  `frontend/public/images/`.
- Every event card now has a **Book** button that is disabled when the event is
  sold out or has started, as the assignment requires.
- Backend hardening: shared CORS configuration, startup environment validation,
  HS256-pinned JWT verification, stricter bearer parsing, generic 500 messages,
  malformed-JSON handling, and deletion protection for events with confirmed
  bookings.
- Test counts are now **backend 83/83** (5 suites) and **frontend 45/45**
  (5 files). The production build succeeds.
- A live event page (`Diwali Celeb`, `DIW-4353`) was verified in a headless
  browser with no console errors; see `TEST_REPORT.md` and
  `screenshots/07-event-details-live.png`.
- The home page now groups the season by category, with an image carousel, a
  horizontal event rail per category and a dedicated page for each category.
  These were verified headlessly; see `screenshots/08-home.png` and
  `screenshots/09-category-concerts.png`.
- The interface was checked at 320, 390, 640 and 768 px. No page overflows
  horizontally, guest sign-in stays visible, and the carousel supports swipe.
  See `screenshots/10-mobile-home.png` and `screenshots/11-tablet-admin.png`.
- `TEST_REPORT.md` is the current test report, and the figures throughout this
  file have been brought up to date with it.
- The optional deployment is done: frontend on Vercel
  (https://kata-tan.vercel.app), API on Render
  (https://event-management-6w72.onrender.com) and MongoDB on Atlas. Health,
  CORS, preflight, and both demo logins were verified against the live URLs.
- Still outstanding: original AI session exports in `prompts/`. All commits are
  pushed; the only commit without the AI trailer is the initial `e2047d6`.

---

## 0. Short verdict (read this first)

| Question | Answer |
| --- | --- |
| Is the application built? | Yes. Backend, frontend, tests, README and screenshots exist. |
| Do all tests pass? | Yes. Backend 83/83, frontend 45/45, zero skipped (see addendum). |
| Is it submission-ready? | **Almost.** Code, docs, tests, screenshots, deployment and push are complete. Only `prompts/` (mandatory AI records) is empty, and the initial `e2047d6` lacks the AI trailer. |
| Any code changes made for this report? | Not at first. A later audit added the disabled Book button, UI redesign and backend hardening (see addendum). |

---

## 1. COMPLETE PROJECT STRUCTURE

Tree of tracked files (`.git/`, `node_modules/`, `dist/` hidden; the assignment
PDF is now committed with the project):

```
event/
├── .gitignore                     Ignore rules: node_modules, .env, coverage, dist, logs
├── README.md                      Full project documentation (rewritten in Stage 6)
├── FINAL_PROJECT_REPORT.md        This report
├── Event Ticket Booking System Incubyte Assessment.pdf   Original brief
├── .freebuff/                     Tool metadata for the AI client (project-id, ignore)
│
├── backend/
│   ├── .env                       Local secrets — IGNORED by Git (exists on disk)
│   ├── .env.example               Template with placeholders only
│   ├── package.json               Scripts, dependencies, Jest config
│   ├── package-lock.json          Locked dependency tree
│   ├── src/
│   │   ├── server.js              Entry point: connect DB, then listen
│   │   ├── app.js                 Express app factory: CORS, JSON, routes, error handlers
│   │   ├── config/
│   │   │   ├── env.js             Reads .env once; exposes config object incl. CORS list
│   │   │   └── db.js              Mongoose connect / disconnect helpers
│   │   ├── models/
│   │   │   ├── User.js            Name, email (unique), bcrypt password, role
│   │   │   ├── Event.js           Event fields, category enum, unique eventCode
│   │   │   └── Booking.js         User ref, event ref, tickets, price snapshot, status
│   │   ├── validators/
│   │   │   ├── authValidator.js   Register and login body rules
│   │   │   ├── eventValidator.js  Event body, search query, seat quantity rules
│   │   │   └── bookingValidator.js Ticket count rules, ObjectId shape check
│   │   ├── services/
│   │   │   ├── authService.js     Register (default role), login, token creation
│   │   │   ├── eventService.js    Create, list, search, get, update, delete, add seats
│   │   │   └── bookingService.js  Book in a transaction, my bookings, cancel in a transaction
│   │   ├── controllers/
│   │   │   ├── authController.js  POST register / login
│   │   │   ├── eventController.js Event CRUD, search, add-seats handlers
│   │   │   └── bookingController.js Book, my bookings, cancel handlers
│   │   ├── routes/
│   │   │   ├── healthRoutes.js    GET /api/health (no database access)
│   │   │   ├── authRoutes.js      POST /api/auth/register, /login
│   │   │   ├── eventRoutes.js     Public reads, admin writes, user booking route
│   │   │   └── bookingRoutes.js   GET /me, POST /:id/cancel
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js  Bearer token check, loads user from DB
│   │   │   ├── adminMiddleware.js Role check (403 for normal users)
│   │   │   ├── errorHandler.js    One JSON error shape, maps Mongoose errors
│   │   │   └── notFoundHandler.js 404 for unknown routes
│   │   ├── utils/
│   │   │   ├── AppError.js        Error with HTTP status and optional details
│   │   │   ├── jwt.js             signToken / verifyToken
│   │   │   └── withTransaction.js Session wrapper, retry, safe error mapping
│   │   └── scripts/
│   │       └── createAdmin.js     Create or promote an admin via env variables
│   └── tests/
│       ├── setupEnv.js            NODE_ENV=test, test JWT secret
│       ├── helpers/testDb.js      In-memory one-node replica set (transactions work)
│       ├── health.test.js         2 tests
│       ├── auth.test.js           11 tests
│       ├── authorization.test.js  9 tests (middleware in isolation)
│       ├── events.test.js         32 tests
│       └── bookings.test.js       27 tests
│
├── frontend/
│   ├── .env.example               VITE_API_URL placeholder
│   ├── index.html                 Entry HTML, fonts, title
│   ├── vite.config.js             React + Tailwind plugins, Vitest jsdom config
│   ├── package.json               Scripts and dependencies
│   ├── package-lock.json          Locked dependency tree
│   └── src/
│       ├── main.jsx               Mounts App inside Router + AuthProvider
│       ├── App.jsx                All routes (public, protected, admin, 404)
│       ├── index.css              Tailwind import, theme tokens, shared classes
│       ├── constants.js           Categories, status badge styles
│       ├── services/api.js        Axios instance, token + 401 interceptors, API groups
│       ├── context/AuthContext.jsx Session state, login/register/logout
│       ├── hooks/useAuth.js       Context reader with a clear error
│       ├── routes/
│       │   ├── ProtectedRoute.jsx Login guard, remembers return path
│       │   └── AdminRoute.jsx     Admin guard (UI only; backend enforces)
│       ├── components/
│       │   ├── Layout.jsx         Navbar, main area, footer
│       │   ├── Navbar.jsx         Links by role, sign in/out
│       │   ├── EventCard.jsx      Event summary card with status badges
│       │   ├── Field.jsx          Labelled input/select with inline errors
│       │   ├── Button.jsx         Variants, sizes, loading state
│       │   ├── Alert.jsx          Error / success / info messages
│       │   ├── Modal.jsx          Accessible dialog, Escape and backdrop close
│       │   ├── PageLoader.jsx     Loading state with role="status"
│       │   ├── EmptyState.jsx     Empty list message with optional action
│       │   ├── CategoryCarousel.jsx Category image carousel (arrows, dots, swipe)
│       │   └── EventRail.jsx      Horizontal snap rail of event cards
│       ├── pages/
│       │   ├── Home.jsx           Category carousel and one event rail per category
│       │   ├── CategoryEvents.jsx One category's upcoming events
│       │   ├── Login.jsx          Email + password, redirect after login
│       │   ├── Register.jsx       Name, email, password, confirm; no role field
│       │   ├── Events.jsx         Upcoming list, search + filters, pagination
│       │   ├── EventDetails.jsx   Details, quantity, estimate, booking
│       │   ├── MyBookings.jsx     Own bookings, status, cancel
│       │   ├── AdminDashboard.jsx Create, edit, delete, add seats
│       │   └── NotFound.jsx       404 page
│       ├── utils/format.js        Currency, date, started check, datetime-local helper
│       └── test/
│           ├── setup.js           jest-dom matchers
│           ├── utils.jsx          Providers, seeded sessions, fixtures
│           ├── auth.test.jsx      10 tests
│           ├── events.test.jsx    14 tests
│           ├── bookings.test.jsx  7 tests
│           ├── admin.test.jsx     8 tests
│           └── home.test.jsx      6 tests
│
├── screenshots/
│   ├── 01-login.png
│   ├── 02-register.png
│   ├── 03-events.png
│   ├── 04-event-details.png
│   ├── 05-my-bookings.png
│   ├── 06-admin-dashboard.png
│   ├── 07-event-details-live.png
│   ├── 08-home.png
│   ├── 09-category-concerts.png
│   ├── 10-mobile-home.png
│   └── 11-tablet-admin.png
│
└── prompts/                       EMPTY — no AI session records (see section 8)
```

**Working tree:** clean. Everything is committed and `main` is in sync with
`origin/main`. The CORS hardening from Stage 6 is part of commit `b7c52d8`.

---

## 2. ASSIGNMENT REQUIREMENTS AUDIT

Read from `Event Ticket Booking System Incubyte Assessment.pdf`.

### Backend endpoints

| # | Requirement | Status | Implemented in |
| --- | --- | --- | --- |
| 1 | `POST /api/auth/register` | COMPLETE | `backend/src/routes/authRoutes.js`, `controllers/authController.js`, `services/authService.js` |
| 2 | `POST /api/auth/login` | COMPLETE | same files; token from `utils/jwt.js` |
| 3 | Token-based auth for protected endpoints | COMPLETE | `middleware/authMiddleware.js`, tested in `tests/authorization.test.js` |
| 4 | `POST /api/events` (admin only) | COMPLETE | `routes/eventRoutes.js`, `controllers/eventController.js:createEvent` |
| 5 | `GET /api/events` (upcoming only) | COMPLETE | `eventService.listUpcomingEvents` |
| 6 | `GET /api/events/search` (name, venue, category, date, price) | COMPLETE | `eventService.searchEvents`, `validators/eventValidator.js` |
| 7 | `PUT /api/events/:id` (admin) | COMPLETE | `eventController.updateEvent`, `eventService.updateEvent` |
| 8 | `DELETE /api/events/:id` (admin) | COMPLETE | `eventController.deleteEvent` |
| 9 | `POST /api/events/:id/add-seats` (admin) | COMPLETE | `eventController.addSeats` with atomic `$inc` |
| 10 | `POST /api/events/:id/book` | COMPLETE | `controllers/bookingController.js:bookTickets` |
| 11 | `GET /api/bookings/me` | COMPLETE | `bookingService.listMyBookings` |
| 12 | `POST /api/bookings/:id/cancel` | COMPLETE | `bookingService.cancelBooking` |
| 13 | Error codes 401 vs 403 | COMPLETE | `adminMiddleware.js`, tests in `authorization.test.js` |

### Data and business rules

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 14 | Event has unique id, code, name, venue, category, date/time, price, seats | COMPLETE | `models/Event.js`; unique index on `eventCode` |
| 15 | Unique event code, clear error on create/update | COMPLETE | `eventService.ensureCodeIsFree`, duplicate-key handler; tests |
| 16 | Tickets whole number, at least 1, not more than seats | COMPLETE | `validators/bookingValidator.js`; tests |
| 17 | Invalid ticket request does not change seats | COMPLETE | Transaction rollback tests in `bookings.test.js` |
| 18 | Past event cannot be booked | COMPLETE | Conditional update with `dateTime: { $gt: now }` |
| 19 | Booking stores user, event, tickets, total, date, status | COMPLETE | `models/Booking.js` |
| 20 | Total price uses price at booking time (snapshot) | COMPLETE | `bookingService.calculateTotalPrice`; test "keeps the price snapshot" |
| 21 | Only owner can cancel | COMPLETE | `bookingService.cancelBooking` user check; 403 test |
| 22 | Cancel only before event starts | COMPLETE | date check in `cancelBooking`; 409 test |
| 23 | Cancel restores exact tickets | COMPLETE | `$inc: { seatsAvailable: booking.tickets }`; tests |
| 24 | Cannot cancel twice | COMPLETE | Conditional `status: 'confirmed'` update; test |
| 25 | Concurrent booking cannot oversell | COMPLETE | Atomic conditional update + transaction; 10-vs-5 race test |
| 26 | Concurrent cancel cannot restore twice | COMPLETE | Conditional update; race test |
| 27 | Transactions commit/abort/end sessions | COMPLETE | `utils/withTransaction.js` (`finally` ends session) |
| 28 | MongoDB deployment (Atlas) | COMPLETE | `config/db.js` reads `MONGODB_URI`; Atlas used in earlier stages, local replica set used for verification |
| 29 | Test DB separated from real data | COMPLETE | `tests/helpers/testDb.js` in-memory replica set |

### Authentication and security

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 30 | Passwords hashed | COMPLETE | `models/User.js` pre-save bcrypt, cost 10 |
| 31 | Passwords never returned | COMPLETE | `select: false`, `toJSON` transform, tests |
| 32 | JWT verification on protected routes | COMPLETE | `middleware/authMiddleware.js` |
| 33 | Admin rights from backend, not frontend | COMPLETE | `adminMiddleware.js` reads `req.user.role` from DB |
| 34 | Client cannot set role or owner | COMPLETE | Validators ignore `role`; owner from token; tests |
| 35 | Client cannot set booking price/status | COMPLETE | `bookingController` reads only tickets; test |
| 36 | Input validation | COMPLETE | Three validators, model rules, error handler |
| 37 | Secrets in env only | COMPLETE | `config/env.js`; `.env` ignored |
| 38 | CORS restricted | COMPLETE | `config/env.js` + `app.js` origins list; preflight checked manually |
| 39 | Ownership check on cancellation | COMPLETE | 403 test |

### Frontend

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 40 | React + Vite + JS + Tailwind + Router + Axios | COMPLETE | `frontend/package.json`, `vite.config.js` |
| 41 | Registration page with validation | COMPLETE | `pages/Register.jsx`; 3 tests |
| 42 | Login page with error handling | COMPLETE | `pages/Login.jsx`; 3 tests |
| 43 | Store auth, handle invalid/expired token | COMPLETE | `context/AuthContext.jsx`, 401 interceptor in `services/api.js` |
| 44 | Events page with name, venue, category, date, price, seats | COMPLETE | `pages/Events.jsx`, `components/EventCard.jsx` |
| 45 | Search bar and filters via search API | COMPLETE | `pages/Events.jsx`; test asserts query params |
| 46 | Booking disabled when sold out, started or guest | COMPLETE | `pages/EventDetails.jsx`; tests |
| 47 | Event details view | COMPLETE | `pages/EventDetails.jsx`, `GET /api/events/:id` |
| 48 | Booking UI with quantity, estimate, confirmation | COMPLETE | `EventDetails.jsx`; tests |
| 49 | My Bookings page with cancel button | COMPLETE | `pages/MyBookings.jsx`; 7 tests |
| 50 | Admin dashboard create/edit/delete/add seats | COMPLETE | `pages/AdminDashboard.jsx`; 8 tests |
| 51 | Admin controls hidden from normal users | COMPLETE | `routes/AdminRoute.jsx`, `Navbar.jsx`; test |
| 52 | Loading, empty and error states | COMPLETE | `PageLoader`, `EmptyState`, `Alert`; tests |
| 53 | Responsive layout | COMPLETE | Checked at 320, 390, 640 and 768 px with no horizontal overflow; see `TEST_REPORT.md` |
| 54 | No dummy data when API data exists | COMPLETE | Every page calls the API; no fixtures in `src` outside tests |

### Process, docs and submission

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 55 | TDD backend Red → Green → Refactor | COMPLETE | Test commits precede implementation; session showed RED (missing module) and GREEN output |
| 56 | TDD frontend | PARTIAL | Tests exist and pass, but were written after the UI in one pass; no RED run |
| 57 | Multiple meaningful commits | COMPLETE | 34 commits, logical boundaries |
| 58 | Descriptive commit messages | COMPLETE | See section 7 |
| 59 | AI co-author trailer, two blank lines | PARTIAL | 33 of 34; only `e2047d6` lacks it |
| 60 | README complete | COMPLETE | Overview, setup, env, API, tests, screenshots, AI usage |
| 61 | Screenshots of the app | COMPLETE | 11 PNGs covering desktop, mobile and tablet, referenced by README |
| 62 | "My AI Usage" section | COMPLETE | README section, honest about AI-heavy work |
| 63 | Original AI session records in `prompts/` | MISSING | Folder exists and is empty |
| 64 | No secrets committed | COMPLETE | History scan found only `.env.example` |
| 65 | Public repo or Git bundle | COMPLETE | Remote configured, 34 commits pushed, `main` synced with `origin/main` |
| 66 | Optional deployed link | COMPLETE | Frontend https://kata-tan.vercel.app · API https://event-management-6w72.onrender.com |

### Transparent completion score

Counted row by row from the tables above (13 backend + 16 data/business +
10 auth/security + 15 frontend + 12 process = 66 items).

| Status | Items |
| --- | --- |
| COMPLETE | 63 |
| PARTIAL | 2 (56 frontend TDD, 59 trailers) |
| MISSING | 1 (63 AI records) |

Arithmetic:

- Mandatory items = 65 (item 66, deployment, is optional and excluded).
- Fully complete mandatory items = 62.
- Partial mandatory items = 2. Missing mandatory item = 1 (AI records).
- Strict score = `62 / 65` = **95.4 %**.
- Weighted score (PARTIAL = 0.5) = `(62 + 1) / 65` = **96.9 %**.
- The optional deployment (item 66) is done: frontend on Vercel, API on Render,
  database on MongoDB Atlas. The 63 COMPLETE total above includes it.

Item 38 (CORS) is complete and committed in `b7c52d8`, so a fresh clone has it.

---

## 3. COMPLETE API DOCUMENTATION

Base URL: `http://127.0.0.1:5000`
All responses are JSON. Error shape everywhere:
`{ "error": { "message": "...", "details": ["..."] } }`
(`details` appears only for validation errors)

### GET /api/health

- **Purpose:** liveness check, no DB access.
- **Auth:** none. **Admin:** no.
- **Request:** no body.
- **Success 200:** `{ "status": "ok", "service": "event-ticket-booking-api" }`
- **Errors:** none defined.

### POST /api/auth/register

- **Purpose:** create a normal user.
- **Auth:** none. **Admin:** no.
- **Body:** `{ "name", "email", "password" }`
- **Rules:** name required, valid email, password ≥ 8 chars with a letter and a number. Any `role` in the body is ignored.
- **Success 201:** `{ "user": { "id", "name", "email", "role", "createdAt", "updatedAt" } }` (no password)
- **Errors:** 400 validation (details list); 409 `Email is already registered` or duplicate-key message.

### POST /api/auth/login

- **Purpose:** check credentials and issue a JWT.
- **Auth:** none. **Admin:** no.
- **Body:** `{ "email", "password" }`
- **Success 200:** `{ "user": { ... }, "token": "<jwt>" }`
- **Errors:** 400 missing/invalid fields; 401 `Invalid email or password` for both wrong password and unknown email.

### GET /api/events

- **Purpose:** paginated list of upcoming events (future `dateTime` only), sorted by date ascending.
- **Auth:** none. **Admin:** no.
- **Query:** `page` (integer ≥ 1, default 1), `limit` (1–100, default 10).
- **Success 200:** `{ "events": [Event], "pagination": { "page", "limit", "total", "totalPages" } }`
- **Errors:** 400 invalid `page`/`limit`.

### GET /api/events/search

- **Purpose:** search and filter upcoming events.
- **Auth:** none. **Admin:** no.
- **Query:** `name`, `venue` (partial, case-insensitive, regex-escaped), `category` (one of concert/conference/sports/theatre), `startDate`, `endDate` (ISO dates), `minPrice`, `maxPrice`, `page`, `limit`.
- **Behaviour:** filters combine with AND; past events are always excluded; `startDate`/`endDate` must be ordered; `minPrice` ≤ `maxPrice`.
- **Success 200:** same shape as `GET /api/events`.
- **Errors:** 400 for any invalid query value.

### GET /api/events/:id

- **Purpose:** one event by id, including past events (used by the details page and admin refresh).
- **Auth:** none. **Admin:** no.
- **Success 200:** `{ "event": Event }`
- **Errors:** 400 malformed id; 404 `Event not found`.

### POST /api/events

- **Purpose:** create an event.
- **Auth:** required. **Admin:** required.
- **Body:** `{ "name", "eventCode", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable" }`
- **Rules:** eventCode 3–20 letters/numbers/`-`/`_`, stored upper case; price finite ≥ 0; seats whole ≥ 0; date valid.
- **Success 201:** `{ "event": Event }`
- **Errors:** 400 validation; 401 no/invalid token; 403 not admin; 409 `An event with this event code already exists`.

### PUT /api/events/:id

- **Purpose:** update any subset of event fields.
- **Auth:** required. **Admin:** required.
- **Body:** any of the event fields; at least one field.
- **Success 200:** `{ "event": Event }`
- **Errors:** 400 validation or malformed id; 401; 403; 404 `Event not found`; 409 duplicate code.

### DELETE /api/events/:id

- **Purpose:** delete an event.
- **Auth:** required. **Admin:** required.
- **Success 200:** `{ "message": "Event deleted", "eventId": "<id>" }`
- **Errors:** 400 malformed id; 401; 403; 404.
- **Note:** it does not check for existing bookings (see section 6).

### POST /api/events/:id/add-seats

- **Purpose:** increase available seats.
- **Auth:** required. **Admin:** required.
- **Body:** `{ "seats": <positive integer> }`
- **Success 200:** `{ "event": Event }` with the new seat count.
- **Errors:** 400 zero, negative, decimal or missing seats, bad id; 401; 403; 404.
- **Implementation:** atomic `$inc`, so two admins cannot overwrite each other.

### POST /api/events/:id/book

- **Purpose:** book tickets for the signed-in user.
- **Auth:** required. **Admin:** not required.
- **Body:** `{ "tickets": <positive integer> }`; any `totalPrice`, `user` or `status` is ignored.
- **Success 201:** `{ "booking": { "id", "tickets", "totalPrice", "bookingDate", "status": "confirmed", "event": { "name", "eventCode", "venue", "category", "dateTime", "ticketPrice" } } }`
- **Errors:** 400 missing/zero/negative/decimal tickets, bad id; 401; 404 event; 409 event started, or `Not enough seats available for this booking`.

### GET /api/bookings/me

- **Purpose:** the caller's bookings, newest first, with event details.
- **Auth:** required. **Admin:** not required.
- **Query:** none.
- **Success 200:** `{ "bookings": [Booking with populated event] }`
- **Errors:** 401.

### POST /api/bookings/:id/cancel

- **Purpose:** cancel the caller's confirmed booking and restore seats.
- **Auth:** required. **Admin:** not required (admin has no special cancel right).
- **Success 200:** `{ "booking": { ...status: "cancelled", event: {...} } }`
- **Errors:** 400 malformed id; 401; 403 `You can only cancel your own bookings`; 404 `Booking not found`; 409 `This booking is already cancelled` or event-started message.

---

## 4. DATABASE EXPLANATION

MongoDB with Mongoose. Three collections.

### User (`backend/src/models/User.js`)

| Field | Type | Rules |
| --- | --- | --- |
| name | String | required, trimmed |
| email | String | required, unique, lower case, trimmed |
| password | String | required, `select: false`, bcrypt hash |
| role | String | enum `user` / `admin`, default `user` |
| timestamps | — | createdAt, updatedAt |

- `pre('save')` hashes the password only when it changed.
- `comparePassword()` uses `bcrypt.compare`.
- `toJSON` gives `id` and removes `password` and `__v`.

### Event (`backend/src/models/Event.js`)

| Field | Type | Rules |
| --- | --- | --- |
| name | String | required, trimmed |
| eventCode | String | required, upper case, **unique index** |
| venue | String | required |
| category | String | enum concert / conference / sports / theatre |
| dateTime | Date | required |
| ticketPrice | Number | required, finite, ≥ 0 |
| seatsAvailable | Number | required, integer, ≥ 0 |
| timestamps | — | createdAt, updatedAt |

### Booking (`backend/src/models/Booking.js`)

| Field | Type | Rules |
| --- | --- | --- |
| user | ObjectId → User | required, indexed |
| event | ObjectId → Event | required, indexed |
| tickets | Number | required, integer ≥ 1 |
| totalPrice | Number | required, finite ≥ 0 (snapshot) |
| bookingDate | Date | required, default now |
| status | String | enum `confirmed` / `cancelled`, default `confirmed` |
| timestamps | — | createdAt, updatedAt |

Extra index: `{ user: 1, createdAt: -1 }` matches the "my bookings, newest
first" query.

### Relationships

```
User 1 ──── many Booking many ──── 1 Event
```

- `Booking.user` stores the buyer. The API always takes the buyer from the JWT,
  never from the body.
- `Booking.event` stores the event. Booking responses populate only
  `name, eventCode, venue, category, dateTime, ticketPrice`.
- Events do not store bookings. "Has this event been booked?" is a query on
  `Booking`.

### Price snapshot, with an example

1. Event price is ₹1,500. User books 2 tickets.
2. Server computes `1500 × 2 = 3000` and saves `totalPrice: 3000` on the booking.
3. Admin later changes the event price to ₹9,000.
4. The old booking still shows ₹3,000. A new booking would use ₹9,000.

This is a copy, not a live link. That is why a price change cannot rewrite an
old bill.

### Transactions: booking

`bookingService.bookTickets` runs inside `withTransaction`:

```js
const event = await Event.findOneAndUpdate(
  { _id: eventId, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
  { $inc: { seatsAvailable: -tickets } },
  { returnDocument: 'after', session }
);
// no match -> explain why (404 / started / not enough seats)
const [booking] = await Booking.create([{ user, event, tickets, totalPrice }], { session });
```

- The filter and the decrement are one atomic operation.
- If the booking insert fails, the callback throws, MongoDB aborts, and the
  seat decrement is undone.
- If no event matches, the service reads the event again to return a precise
  error instead of a generic one.

### Concurrent bookings: 5 seats, 10 requests

1. Ten requests arrive with `tickets: 1`.
2. Each runs the same conditional update.
3. MongoDB applies them one at a time. The first five match
   `seatsAvailable >= 1`; the last five find 0 seats and match nothing.
4. Only five bookings are created. Seats end at 0. No negative value.

The repository test `cannot oversell seats under concurrent requests` asserts
exactly 5 created, 5 rejected, 0 seats left.

### Transactions: cancellation

```js
const update = await Booking.updateOne(
  { _id, user, status: 'confirmed' },
  { $set: { status: 'cancelled' } },
  { session }
);
if (update.modifiedCount !== 1) throw new AppError('This booking is already cancelled', 409);
await Event.updateOne({ _id: event }, { $inc: { seatsAvailable: tickets } }, { session });
```

- Ownership, status and event-start checks happen first for clear errors.
- The conditional update is the real guard: only one request can flip
  `confirmed → cancelled`.
- Seats are restored in the same transaction, so a failure to restore also
  rolls back the cancellation.

### Transaction helper

`utils/withTransaction.js`:

- starts a session,
- runs the callback inside `session.withTransaction` (Mongoose retries
  transient errors),
- turns `AppError` into itself,
- turns write conflicts into 409 with a safe message,
- turns unknown errors into a generic 500 and logs the real one,
- always ends the session in `finally`.

Transactions need a replica set. Tests use a one-node in-memory replica set
(`tests/helpers/testDb.js`), so the real Atlas database is never touched.

---

## 5. TEST REPORT

### Backend

Command:

```bash
cd backend
npx jest --coverage --runInBand
```

| Suite | Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- |
| tests/health.test.js | 3 | 3 | 0 | 0 |
| tests/auth.test.js | 11 | 11 | 0 | 0 |
| tests/authorization.test.js | 9 | 9 | 0 | 0 |
| tests/events.test.js | 33 | 33 | 0 | 0 |
| tests/bookings.test.js | 27 | 27 | 0 | 0 |
| **Total** | **83** | **83** | **0** | **0** |

Actual output (final run):

```
Test Suites: 5 passed, 5 total
Tests:       83 passed, 83 total
Snapshots:   0 total
Time:        38.656 s, estimated 84 s
EXIT:0
```

Coverage, generated in this run:

```
All files | % Stmts 93.3 | % Branch 84.15 | % Funcs 95.83 | % Lines 93.46
```

Weakest files: `utils/withTransaction.js` (63.15 % statements, error branches
not exercised), `utils/jwt.js` (85.71 %), `services/eventService.js`
(91.93 %). These are branch gaps, not failing behaviour.

### Frontend

Command:

```bash
cd frontend
npx vitest run
```

| File | Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- |
| src/test/auth.test.jsx | 10 | 10 | 0 | 0 |
| src/test/events.test.jsx | 14 | 14 | 0 | 0 |
| src/test/bookings.test.jsx | 7 | 7 | 0 | 0 |
| src/test/admin.test.jsx | 8 | 8 | 0 | 0 |
| src/test/home.test.jsx | 6 | 6 | 0 | 0 |
| **Total** | **45** | **45** | **0** | **0** |

Actual output (final run):

```
 Test Files  5 passed (5)
      Tests  45 passed (45)
   Start at  16:02:26
   Duration  15.33s
EXIT:0
```

Production build: `npm run build` transformed **130 modules** and wrote
`dist/index.html`, one CSS bundle and one JS bundle without errors.

Frontend tests mock the API module. They test UI behaviour, not the network.

**No frontend coverage report was generated.** The coverage provider package is
not installed, and adding it was out of scope for this report. No percentage is
claimed.

### Integration

A temporary script (not committed) ran against the real API with a local
one-node replica set and seeded data.

Command: `node /tmp/e2e.js` while the API and demo DB were running.

Result: **38 checks passed, 0 failed.** It covered:

- register, duplicate email, wrong password, login, admin login
- 401 without token, 403 for normal user on admin routes
- listing, name/venue/category/price filters, invalid query
- create event, duplicate code, update, add seats, delete
- book 2 tickets, server-calculated total, reduced seats
- zero tickets, excessive tickets, past event booking
- my bookings for one user only, other user sees none
- other-user cancel 403, owner cancel 200, seats restored, second cancel 409
- 5 seats with 10 parallel bookings, and two parallel cancels

This script and its database were deleted after the run. It is not part of the
repository, so re-running it needs the script rebuilt.

### Transaction and concurrency tests

Inside `backend/tests/bookings.test.js`, using the in-memory replica set:

1. `does not deduct seats or create a booking when the booking fails`
2. `cannot oversell seats under concurrent requests` (10 parallel, 5 seats)
3. `does not restore seats when the cancellation fails`
4. `cannot restore seats twice under concurrent cancellations`
5. `rejects a second cancellation without restoring seats twice`
6. `rejects a cancellation after the event has started`

All pass. They also assert the stored seat count after each race.

### Skipped or blocked tests

None. No suite was skipped, and no test was weakened or removed.

---

## 6. SECURITY AUDIT

| Area | Implementation | Status |
| --- | --- | --- |
| Password hashing | bcrypt cost 10 in `User.pre('save')`; hash hidden by `select:false` and `toJSON` | Pass |
| JWT authentication | `utils/jwt.js` signs `sub` + `role`, `middleware/authMiddleware.js` verifies and reloads the user | Pass |
| Admin authorization | `adminMiddleware.js` checks the DB role; token role is ignored | Pass |
| Input validation | validators for auth/event/booking/query; model rules; 400 with details | Pass |
| Secret management | `config/env.js` only; `.env` ignored; `.env.example` has placeholders | Pass |
| CORS | `CORS_ORIGIN` list (default localhost:5173); unknown origin gets no header | Pass |
| Booking ownership | Buyer comes from `req.user.id`; booking body cannot set user | Pass |
| Cancel ownership | `bookingService.cancelBooking` compares stored user with the caller | Pass |
| Atomic seat deduction | Conditional `findOneAndUpdate` with `$gte` and `$inc` | Pass |
| Transaction rollback | `withTransaction` aborts on throw; sessions ended in `finally` | Pass |
| Overselling protection | Race test: 5 seats, 10 requests → 5 bookings | Pass |
| Error leakage | Unknown DB errors become generic 500; details logged server-side only | Pass |
| Duplicate keys | Clear 409 messages for email and event code | Pass |

### Unresolved risks

1. **Token storage:** the JWT is in `localStorage`. Any XSS on the site could
   read it. A production app would prefer an httpOnly cookie with CSRF
   protection.
2. **No rate limiting** on login or booking. Brute force is not slowed.
3. **No token revocation or refresh.** Logout only clears local storage; the
   token stays valid until it expires (default 1 day).
4. **Delete event ignores bookings.** An admin can delete an event that has
   confirmed bookings, orphaning them. Not an assignment rule, but a data
   consistency gap.
5. **No pagination on "my bookings".** A user with many bookings gets all of
   them in one response.
6. **Frontend role guard is cosmetic.** That is intended: the API enforces the
   real rules, and tests prove a forged token cannot gain admin.

No secret value was printed while preparing this report. `backend/.env` holds
the real MongoDB URL and JWT secret and is ignored by Git.

---

## 7. GIT COMMIT HISTORY

Chronological, oldest first. The 30 commits present when this report was
finalised, verified with `git log --reverse --format='%h | %s' --name-only`.
The later documentation commits are not listed.

| # | Hash | Message | Main changes | AI trailer |
| --- | --- | --- | --- | --- |
| 1 | `e2047d6` | first commit | `README.md` stub (UTF-16) | **Missing** |
| 2 | `58f486e` | feat: add backend foundation with health check | Express app, env config, DB connection, error handler, health route, health test, `.gitignore`, backend package files | Present |
| 3 | `44e1116` | test: add registration, login and authorization tests | auth tests, authorization tests, test DB helper, test env setup | Present |
| 4 | `778fc2a` | feat: add user model and auth endpoints | User model, auth validator/service/controller/routes, JWT util, error handler update | Present |
| 5 | `e0d175c` | feat: add authentication and admin middleware | `authMiddleware.js`, `adminMiddleware.js` | Present |
| 6 | `9405fcd` | feat: add admin bootstrap script | `scripts/createAdmin.js` | Present |
| 7 | `ad16ea4` | test: add failing tests for event management | 32 event tests written first (RED) | Present |
| 8 | `6984e09` | feat: add event model and request validation | Event model, event validator | Present |
| 9 | `faa8d7f` | feat: add event endpoints for CRUD, search and add-seats | Event service/controller/routes, mount in app | Present |
| 10 | `d1fbbfd` | test: add booking and cancellation tests | 27 booking tests, test DB switched to replica set | Present |
| 11 | `6bef1c6` | feat: add booking model and transaction helper | Booking model, booking validator, `withTransaction` | Present |
| 12 | `25dda1c` | feat: add booking endpoints and event lookup by id | Booking service/controller/routes, `GET /api/events/:id`, event tests | Present |
| 13 | `d825e4b` | feat: add React, Vite and Tailwind frontend setup | Vite config, Tailwind theme, API client, format helpers, constants | Present |
| 14 | `2cc9417` | feat: add shared UI components and authentication state | 9 components, auth context, `useAuth`, route guards | Present |
| 15 | `b9fabbe` | feat: add login, registration and events pages | Login, Register, Events, EventDetails, NotFound | Present |
| 16 | `40ada23` | feat: add my bookings and admin dashboard pages | MyBookings, AdminDashboard, App, main | Present |
| 17 | `4f8c70c` | test: add frontend tests for the main user flows | 4 test files, setup, helpers | Present |
| 18 | `68ac2fc` | feat(ui): establish the ticket-office design system | Theme tokens, shared classes and a refresh of every screen | Present |
| 19 | `1735841` | feat(events): redesign the catalogue, cards and details view | Card layout, filters and event detail page | Present |
| 20 | `1b2ad04` | feat(ui): restyle authentication, bookings and admin screens | Login, register, my-bookings and admin layouts | Present |
| 21 | `c2f8eb5` | feat(assets): bundle season photography and interface icons | `frontend/public/images/`, UI icons | Present |
| 22 | `b7c52d8` | fix(backend): validate configuration and harden auth and errors | Env validation, CORS list, HS256 pin, bearer parsing, generic 500s | Present |
| 23 | `76cc57b` | fix(events): protect booked events and cover failure paths | Delete guard, extra service tests | Present |
| 24 | `1589059` | docs: rewrite README for setup, architecture and AI usage | Full README | Present |
| 25 | `ccd6e1b` | docs: add test report, final report and verification screenshots | `TEST_REPORT.md`, this report, screenshots `01`–`07` | Present |
| 26 | `34e1ff1` | feat(home): group the season into category carousels | Home, CategoryEvents, CategoryCarousel, EventRail, category route | Present |
| 27 | `49f7ae1` | test(home): cover category sections and carousel controls | `home.test.jsx` (6 tests) | Present |
| 28 | `16f2cf5` | docs: document the category home page and refresh screenshots | README, reports, screenshots `08`–`09` | Present |
| 29 | `64d2d1c` | feat(ui): improve phone and tablet layout | Visible guest sign-in, swipe carousel, rail fades and overscroll containment | Present |
| 30 | `facf02c` | docs: record responsive checks and add mobile screenshots | Responsive tables, screenshots `10`–`11` | Present |

### Attribution checks

- Trailer text: `Co-authored-by: Codebuff <noreply@codebuff.com>`.
- 33 of 34 commits have it, each preceded by **two blank lines**. Verified by
  reading the raw commit object with `git cat-file commit <hash>`.
- `e2047d6` predates the AI work and has no trailer. Fixing it needs a history
  rewrite, so it was left as-is.
- No `.env`, connection string or JWT secret appears anywhere in history.
  `git log --all --name-only` shows only `backend/.env.example` and
  `frontend/.env.example`.
- Commit messages are descriptive and use `feat:` / `test:` prefixes.

### Committed state

Nothing is left uncommitted. The README rewrite, CORS hardening, all 11
screenshots and the assignment PDF are part of the history, and `main` matches
`origin/main`.

---

## 8. README AND SUBMISSION REQUIREMENTS

| Check | Result |
| --- | --- |
| README exists and is readable UTF-8 | Yes, 19.6 KB |
| Project overview and problem statement | Present |
| Features list | Present |
| Architecture and data models | Present |
| Prerequisites | Present |
| Backend setup commands | Present |
| Frontend setup commands | Present |
| Admin creation command | Present (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) |
| Environment variables with placeholders | Present, no real values |
| API documentation | All 13 endpoints, bodies, responses, errors |
| Business rules | Present |
| Test commands and actual results | Present, matches this report |
| Screenshots section | 11 images (desktop, mobile, tablet), paths verified on disk |
| "My AI Usage" section | Present, honest, with fixes and limitations |
| No secrets | Verified with a search for connection strings |
| `prompts/` session records | **EMPTY — requirement not met** |
| Public repo | Remote configured; 34 commits pushed, `main` in sync with `origin/main` |
| Optional deploy link | Frontend https://kata-tan.vercel.app · API https://event-management-6w72.onrender.com |

Installation steps were exercised during this project: `npm install`,
`npm start`, `npm run dev`, `npm test`, `npm run build` all succeeded. The
README was not tested from a clean clone on a second machine.

---

## 9. RUNNING THE PROJECT

**Two terminals are enough** when you use Atlas. Add a third only if you run
MongoDB locally.

### Terminal 1 — backend

```bash
cd backend
npm install                     # first time only
cp .env.example .env            # then edit .env
npm start
```

`backend/.env` values (placeholders only):

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/event-ticket-booking
JWT_SECRET=<long-random-string>
JWT_EXPIRES_IN=1d
PORT=5000
CORS_ORIGIN=http://127.0.0.1:5173,http://localhost:5173
```

Health check: `curl http://127.0.0.1:5000/api/health`

First admin (separate command, same terminal):

```bash
ADMIN_NAME="Event Admin" \
ADMIN_EMAIL="admin@example.com" \
ADMIN_PASSWORD="AdminPass123" \
node src/scripts/createAdmin.js
```

### Terminal 2 — frontend

```bash
cd frontend
npm install                     # first time only
cp .env.example .env            # VITE_API_URL=http://127.0.0.1:5000
npm run dev
```

Open `http://127.0.0.1:5173`.

### Backend tests (any terminal)

```bash
cd backend
npm test                        # jest --runInBand
npx jest --coverage --runInBand # with coverage report
```

### Frontend tests (any terminal)

```bash
cd frontend
npm test                        # vitest run
```

If MongoDB is local instead of Atlas, start a replica set first, because
booking and cancellation use transactions:

```bash
mongod --replSet rs0 --dbpath <db-folder>
# in another shell, initiate once:
#   rs.initiate() in mongosh
```

---

## 10. INTERVIEW PREPARATION

### 10.1 Project in 60 seconds

"EventHub is a full-stack ticket booking app. Users register and log in. They
browse upcoming events, search by name, venue, date, category and price, and
book a number of tickets. They can see their own bookings and cancel before the
event starts. Admins create, edit and delete events and add seats. The backend
is Node, Express and MongoDB. Seat changes use MongoDB transactions and atomic
conditional updates, so two users cannot oversell the last seat. The frontend is
React with Tailwind and talks to the API through Axios. Everything is covered by
81 backend tests and 36 frontend tests."

### 10.2 Problem it solves

Selling a fixed number of seats to many users at the same time. Without care,
two requests can both read "1 seat left" and both book it. This app does the
check and the decrement in one database operation inside a transaction, so the
seat count stays correct. It also keeps a price snapshot so old bookings keep
their original amount.

### 10.3 Architecture

- **Backend:** routes → middleware → controllers → services → Mongoose models.
  Validators run before the database. One error handler shapes every failure.
- **Frontend:** pages → services (`api.js`) → backend. One auth context holds
  the session. Route guards protect pages, while the server enforces the rules.
- **Database:** User, Event and Booking collections, linked by ObjectId refs.

### 10.4 Frontend-to-backend request flow

1. A page calls a function such as `eventsApi.search(params)`.
2. Axios adds the base URL and the Bearer token.
3. Express matches the route, runs `authenticate` (and `requireAdmin` if needed).
4. The controller validates the input, then calls a service.
5. The service queries MongoDB and returns documents.
6. The controller sends JSON; the page updates its state.
7. A 401 anywhere makes the interceptor log the user out.

### 10.5 Authentication flow

- Register: validate, check duplicate email, hash password in the model hook,
  save with role `user`.
- Login: find user with `+password`, compare with bcrypt, sign a JWT with `sub`
  and `role`, return user and token.
- The frontend stores both and sends the token on later requests.

### 10.6 JWT and middleware

`signToken` puts the user id in `sub` and adds an expiry. `authenticate` reads
`Authorization: Bearer <token>`, verifies the signature, then loads the user
from the database. Loading the user matters: if the role changes or the user is
deleted, the next request sees that at once. `requireAdmin` checks
`req.user.role === 'admin'` and returns 403 otherwise. A token claim alone can
never make someone an admin.

### 10.7 Schema relationships

```
User 1 ───< Booking >─── 1 Event
```

A booking stores the buyer and the event, the ticket count, the total price at
that moment, the booking date and the status. Events and users do not store
booking arrays; queries go through the Booking collection and its indexes.

### 10.8 Event creation and search

Creation is admin-only. The code is trimmed to upper case and checked against
the unique index, so `rock-001` and `ROCK-001` cannot both exist. Search builds
one MongoDB filter object. `name` and `venue` become escaped case-insensitive
regexes; category is an exact match; price becomes `$gte` / `$lte`; dates set a
`dateTime` range that always starts at "now", so past events never appear. All
filters combine with AND.

### 10.9 Booking flow

1. The route needs a valid token.
2. The validator reads only `tickets`; it must be a whole number ≥ 1.
3. The service runs a transaction with a conditional seat update.
4. The total is calculated on the server and the booking is created in the same
   session.
5. The response includes the booking and event details.
6. The frontend reloads the event, so the seat count is fresh.

### 10.10 Atomic seat deduction

```js
Event.findOneAndUpdate(
  { _id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
  { $inc: { seatsAvailable: -tickets } },
  { session }
)
```

MongoDB matches and updates in one operation. The condition and the change
cannot be split by another request. That is the difference from
"read, check in JavaScript, then write", which can oversell.

### 10.11 MongoDB transactions

A transaction groups the seat update and the booking insert. If either fails,
nothing is saved. `withTransaction` starts a session, uses
`session.withTransaction` so transient errors retry, maps errors safely, and
always ends the session. Tests need a replica set, so the test helper starts a
one-node in-memory replica set.

### 10.12 Cancellation and seat restoration

1. Load the booking; 404 if missing.
2. Compare the stored user with the caller; 403 if different.
3. Reject if the status is not `confirmed`, or if the event has started.
4. Conditional update `confirmed → cancelled`; if nothing changed, another
   request already cancelled it.
5. Add the tickets back with `$inc` in the same transaction.
6. Return the updated booking.

### 10.13 TDD: Red, Green, Refactor

Backend stages started with failing tests. For example, the booking suite failed
with `Cannot find module '../src/models/Booking'` before the model existed. Then
the minimum code made all tests pass, and a refactor step improved structure
without changing behaviour. The commit order shows test commits before
implementation commits for events and bookings. The frontend tests were written
after the UI, so that part is not strict red-first TDD; I state that openly.

### 10.14 Technical challenges and solutions

| Challenge | Solution |
| --- | --- |
| Two users could book the last seat | Conditional atomic update + transaction |
| Double cancel restoring seats twice | Conditional status update inside a transaction |
| MongoDB transaction tests failed on a standalone server | Switched the test DB to a one-node in-memory replica set |
| Mongo driver 7 + Jest failed on dynamic `import('os')` | Test-only `runtimeAdapters: { os }` option |
| Duplicate event codes with different case | Store codes upper case + unique index + clear 409 |
| User-supplied price or role | Ignore those fields; server calculates and reads the role from the DB |
| Search regex injection | Escape user text before building `$regex` |
| Stale server hid new routes in a browser check | Found the old PID holding port 5000 and restarted correctly |
| Wrong expected value in one of my own tests | Fixed the test arithmetic, not the code |

### 10.15 How AI tools were used

Freebuff/Codebuff wrote most of the boilerplate, tests and UI from my stage
prompts. I set the stage boundaries, reviewed each stage, ran the tests and
approved commits. The AI also found real configuration bugs (replica set, driver
adapter, stale server). I checked its output with tests, a live API script and
browser screenshots. Every AI-assisted commit carries the trailer; the initial
manual `e2047d6` does not, and I reported that instead of rewriting history.

### 10.16 What I learned

- Concurrency safety comes from the database condition, not from JavaScript
  checks.
- Tests are the review tool for AI output; passing tests caught real mistakes.
- Small stages and small commits make a large project easy to reason about.
- Secrets and test data isolation must be designed from the first commit.
- Documentation is part of the product, not an afterthought.

### 10.17 Fifteen likely interview questions with answers

1. **Why did you choose this stack?**
   JavaScript on both sides, MongoDB fits a document-shaped event and booking
   model, and Express keeps the layers small and readable.

2. **How do you prevent overselling?**
   `findOneAndUpdate` with a filter on seats and date plus `$inc`, inside a
   transaction. The database applies it atomically.

3. **Why not read the seats, then update?**
   Between the read and the write another request can change the seats. A
   conditional update cannot be split.

4. **What if creating the booking fails after seats are deducted?**
   The whole transaction aborts, so the decrement is rolled back.

5. **Why is the price stored on the booking?**
   It is a snapshot. Later event price changes must not change past bills.

6. **How do you stop a user from becoming an admin?**
   The register validator never reads `role`, the schema default is `user`, and
   admin-only routes check the role stored in the database.

7. **Why load the user from the database on each request?**
   So a changed role or deleted account takes effect immediately, and a token
   claim alone cannot grant rights.

8. **What is the difference between 401 and 403 here?**
   401 means no valid token. 403 means a valid user who is not allowed, for
   example a normal user on an admin route or cancelling someone else's booking.

9. **How does search prevent regex injection?**
   User text is escaped before it is used in `$regex`, and `$options: 'i'` gives
   case-insensitive matching.

10. **How are past events handled?**
    List and search always filter `dateTime > now`. Booking repeats the check in
    the conditional update. Cancellation rejects started events.

11. **How do you guarantee one cancellation per booking?**
    The status update only matches `status: 'confirmed'`. A second request
    matches nothing and returns 409.

12. **Why do tests use a replica set?**
    MongoDB only allows transactions on a replica set. The helper starts a
    one-node in-memory replica set, so tests are isolated and realistic.

13. **How is input validated?**
    Layer one is a validator per area with clear field messages. Layer two is
    the Mongoose schema and unique indexes. The error handler turns both into
    one JSON shape.

14. **How does the frontend know the user is signed in?**
    `AuthContext` holds user and token from localStorage, Axios attaches the
    token, and a 401 response clears the session.

15. **What would you improve with more time?**
    httpOnly cookies, rate limiting, pagination for bookings, a guard against
    deleting events with bookings, and a proper committed integration test
    suite instead of an ad-hoc script.

---

## 11. FINAL SUMMARY

### Completion

- 66 requirements checked (65 mandatory, 1 optional).
- COMPLETE: 63. PARTIAL: 2. MISSING: 1.
- Strict mandatory score: `62 / 65` = **95.4 %**.
- Weighted score (PARTIAL = 0.5): `(62 + 1) / 65` = **96.9 %**.
- The optional deployment is done: frontend https://kata-tan.vercel.app, API
  https://event-management-6w72.onrender.com (health at `/api/health`), database
  on MongoDB Atlas.

### Mandatory requirements not fully complete

1. **`prompts/` is empty (MISSING).** Original AI session records are required.
   Only you can export them. Do not summarize them.
2. **Frontend TDD (PARTIAL).** Tests exist and pass, but were written after the
   UI in one pass, so there is no recorded RED run.
3. **AI trailers (PARTIAL).** 33 of 34 commits have the trailer; only the
   initial `e2047d6` lacks it. Rewriting history needs your approval.

### Bugs and risks to watch

- Deleting an event does not block existing bookings (orphan risk).
- Token in localStorage; no rate limiting; no revocation.
- Frontend has no test coverage report.
- Responsive layout was verified in a headless browser at 320–768 px, not on
  physical devices.
- README installation was not tested from a clean clone on another machine.

### Genuinely ready for submission?

**Almost.** Code, documentation, tests, screenshots, the live deployment and the
pushed repository are in good shape. Add the original AI session exports to
`prompts/` and the project is ready. The single missing trailer on `e2047d6` is
the only other gap and needs a history rewrite to fix.

### Five things to understand before the interview

1. **Why the conditional update beats read-then-write** for seat safety.
2. **How the transaction wraps seat change + booking insert** and what rollback
   means in practice.
3. **Why the role is read from the database**, and why a JWT claim alone is not
   trusted.
4. **Why the price is copied into the booking** (snapshot) and how the total is
   calculated on the server.
5. **How the ownership check works on cancel**, and why the conditional status
   update prevents a double refund of seats.

---

*Prepared by reading the repository, the assignment PDF, the test suites and the
Git history. No code was changed and no commit was created.*
