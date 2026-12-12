# Final Project Report — EventHub (Event Ticket Booking System)

**Repository:** `https://github.com/Aayush5154/Event-Management.git`  
**Branch:** `main` (35 commits in history, plus local improvements ready for review)  
**Live App:** Frontend on [Vercel](https://kata-tan.vercel.app) · API on [Render](https://event-management-6w72.onrender.com) (`GET /api/health`)

Everything in this report was checked directly against the files, the assignment PDF, the Git log, and actual test runs on this machine. No secret values or credentials are exposed anywhere in this document.

---

## Quick Summary

| Question | Current State |
| --- | --- |
| Is the app complete? | Yes. Backend API, React frontend, tests, documentation, screenshots, and live deployment are all in place. |
| Do all tests pass? | Yes. **Backend: 84/84 passed** (5 suites, 91.57% statement coverage). **Frontend: 46/46 passed** (5 files). **Build: 130 modules built cleanly.** |
| What was improved in the local review? | Fixed date-only `endDate` search (`YYYY-MM-DD`) so events later that day are included, allowed decimal prices (`step="0.01"`) in admin forms, showed seat-addition errors inside the modal, added `prompts/freebuff-prompts.txt`, and cleaned up report contradictions. |
| What still needs attention before submitting? | 1) Confirm & commit the local changes. 2) If Freebuff/OpenCode can export full chat replies (beyond the prompts already saved in `prompts/freebuff-prompts.txt`), add those exports too. 3) Early commit `e2047d6` has no AI trailer (intentional, as it predates AI work). |

---

## 1. Complete Project Structure

```text
event/
├── .gitignore                                       # Ignores node_modules, .env, coverage, dist, logs
├── README.md                                        # Main setup guide, API reference, screenshots, AI usage
├── TEST_REPORT.md                                   # Detailed test runs, live checks, and responsive audit
├── FINAL_PROJECT_REPORT.md                          # This complete project review and interview guide
├── render.yaml                                      # Render deployment blueprint for the backend
├── Event Ticket Booking System Incubyte Assessment.pdf  # Original assignment brief (source of truth)
│
├── prompts/
│   └── freebuff-prompts.txt                         # Verbatim prompts used across all Freebuff stages
│
├── screenshots/                                     # 11 real app screenshots (desktop, mobile, tablet)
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
├── backend/
│   ├── .env                                         # Local secrets (ignored by Git)
│   ├── .env.example                                 # Safe placeholder template
│   ├── package.json                                 # Dependencies, scripts, Jest setup
│   ├── package-lock.json
│   ├── src/
│   │   ├── server.js                                # Connects to MongoDB, then starts HTTP server
│   │   ├── app.js                                   # Express app setup: CORS, JSON limit, routes, errors
│   │   ├── config/
│   │   │   ├── env.js                               # Loads .env once and validates required settings
│   │   │   └── db.js                                # Mongoose connect / disconnect helpers
│   │   ├── models/
│   │   │   ├── User.js                              # Name, unique email, bcrypt password, role
│   │   │   ├── Event.js                             # Event details, category enum, unique uppercase code
│   │   │   └── Booking.js                           # User ref, event ref, tickets, price snapshot, status
│   │   ├── validators/
│   │   │   ├── authValidator.js                     # Checks register/login inputs
│   │   │   ├── eventValidator.js                    # Checks event fields, search filters, seat counts
│   │   │   └── bookingValidator.js                  # Checks ticket counts and MongoDB ObjectId format
│   │   ├── services/
│   │   │   ├── authService.js                       # Registration (always "user"), login, JWT signing
│   │   │   ├── eventService.js                      # CRUD, upcoming filter, search, booking-safe delete, add seats
│   │   │   └── bookingService.js                    # Transactional booking, my bookings, safe cancellation
│   │   ├── controllers/
│   │   │   ├── authController.js                    # HTTP handlers for register & login
│   │   │   ├── eventController.js                   # HTTP handlers for event endpoints
│   │   │   └── bookingController.js                 # HTTP handlers for booking & cancellation endpoints
│   │   ├── routes/
│   │   │   ├── healthRoutes.js                      # GET /api/health
│   │   │   ├── authRoutes.js                        # /api/auth/*
│   │   │   ├── eventRoutes.js                       # /api/events/* (public reads, admin writes, user book)
│   │   │   └── bookingRoutes.js                     # /api/bookings/* (authenticated user)
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js                    # Verifies JWT and loads fresh user from DB
│   │   │   ├── adminMiddleware.js                   # Checks req.user.role === 'admin' (403 otherwise)
│   │   │   ├── errorHandler.js                      # Formats all errors into one clean JSON structure
│   │   │   └── notFoundHandler.js                   # Returns JSON 404 for unknown routes
│   │   ├── utils/
│   │   │   ├── AppError.js                          # Custom error class with HTTP status and details
│   │   │   ├── jwt.js                               # HS256 JWT sign & verify helpers
│   │   │   └── withTransaction.js                   # Runs work inside a MongoDB session/transaction safely
│   │   └── scripts/
│   │       └── createAdmin.js                       # CLI script to create or promote an admin user
│   └── tests/
│       ├── setupEnv.js                              # Sets test env vars (never touches Atlas)
│       ├── helpers/testDb.js                        # In-memory MongoDB 1-node replica set for tests
│       ├── health.test.js                           # 3 tests
│       ├── auth.test.js                             # 11 tests
│       ├── authorization.test.js                    # 9 tests
│       ├── events.test.js                           # 34 tests
│       └── bookings.test.js                         # 27 tests
│
└── frontend/
    ├── .env.example                                 # Placeholder VITE_API_URL
    ├── index.html                                   # Root HTML and fonts
    ├── vercel.json                                  # SPA rewrite rule for Vercel
    ├── vite.config.js                               # Vite + Tailwind + Vitest config
    ├── package.json
    ├── package-lock.json
    ├── public/images/                               # Bundled local event & category photos
    └── src/
        ├── main.jsx                                 # Renders App inside BrowserRouter + AuthProvider
        ├── App.jsx                                  # Route table (public, protected, admin, 404)
        ├── index.css                                # Tailwind CSS v4 + design tokens
        ├── constants.js                             # Event categories & booking status badge styles
        ├── services/api.js                          # Shared Axios client, token/401 interceptors, API calls
        ├── context/AuthContext.jsx                  # Holds logged-in user, token, login/register/logout
        ├── hooks/useAuth.js                         # Safe helper to read AuthContext
        ├── routes/
        │   ├── ProtectedRoute.jsx                   # Redirects guests to /login
        │   └── AdminRoute.jsx                       # Redirects non-admins away from /admin
        ├── components/                              # Reusable UI pieces (Navbar, EventCard, Modal, etc.)
        ├── pages/                                   # Home, Events, CategoryEvents, EventDetails, Login, Register, MyBookings, AdminDashboard, NotFound
        ├── utils/                                   # Currency/date formatters and image pickers
        └── test/                                    # Vitest setup + 5 UI test files (46 tests total)
```

---

## 2. Assignment Requirements Audit

Checked line-by-line against `Event Ticket Booking System Incubyte Assessment.pdf`:

### Backend API & Business Rules

| Requirement | Status | Where It Lives / Proof |
| --- | --- | --- |
| Node.js + Express + persistent DB (MongoDB) | COMPLETE | `backend/src/app.js`, `config/db.js` |
| `POST /api/auth/register` & `POST /api/auth/login` | COMPLETE | `authRoutes.js`, `authController.js`, `authService.js` |
| JWT token auth & 401/403 status codes | COMPLETE | `authMiddleware.js`, `adminMiddleware.js`, `tests/authorization.test.js` |
| `POST /api/events` (Admin only) | COMPLETE | `eventRoutes.js`, `eventController.js:createEvent` |
| `GET /api/events` (upcoming only) | COMPLETE | `eventService.listUpcomingEvents` (`dateTime > now`) |
| `GET /api/events/search` (name, venue, category, date, price) | COMPLETE | `eventService.searchEvents`, `eventValidator.js` (includes date-only `endDate` fix) |
| `PUT /api/events/:id` & `DELETE /api/events/:id` (Admin only) | COMPLETE | `eventController.js`, `eventService.js` (also guards events with confirmed bookings) |
| `POST /api/events/:id/add-seats` (Admin only) | COMPLETE | `eventController.addSeats`, atomic `$inc` |
| `POST /api/events/:id/book` | COMPLETE | `bookingController.bookTickets`, `bookingService.bookTickets` |
| `GET /api/bookings/me` | COMPLETE | `bookingService.listMyBookings` (newest first, owner from JWT) |
| `POST /api/bookings/:id/cancel` | COMPLETE | `bookingService.cancelBooking` |
| Unique event code (clear error on duplicate) | COMPLETE | `Event.js` unique index + `ensureCodeIsFree` + 409 response |
| Whole-number tickets >= 1 and <= seats available | COMPLETE | `bookingValidator.js`, `Booking.js`, atomic `findOneAndUpdate` |
| No past-event bookings | COMPLETE | `dateTime: { $gt: now }` in atomic filter |
| Price snapshot saved at booking time | COMPLETE | `totalPrice` calculated server-side and stored on `Booking` |
| Safe cancellation (owner only, before start, once, restores seats) | COMPLETE | `bookingService.cancelBooking` inside `withTransaction` |
| Concurrency protection (no overselling or double seat restore) | COMPLETE | Verified by race tests in `tests/bookings.test.js` |

### Frontend Application

| Requirement | Status | Where It Lives / Proof |
| --- | --- | --- |
| React + Tailwind SPA | COMPLETE | `frontend/src`, Tailwind CSS v4 |
| Registration & Login forms | COMPLETE | `Register.jsx`, `Login.jsx` (10 tests in `auth.test.jsx`) |
| Homepage / dashboard showing upcoming events | COMPLETE | `Home.jsx`, `Events.jsx`, `CategoryEvents.jsx` |
| Search & filter events | COMPLETE | `Events.jsx` connected to `GET /api/events/search` |
| Book button disabled when sold out or started | COMPLETE | `EventCard.jsx` and `EventDetails.jsx` |
| Quantity picker, price estimate, booking confirmation | COMPLETE | `EventDetails.jsx` |
| My Bookings page with Cancel button | COMPLETE | `MyBookings.jsx` (disabled when cancelled or started) |
| Admin UI (create, edit, delete, add seats) | COMPLETE | `AdminDashboard.jsx` |
| Visually clean, responsive layout | COMPLETE | Verified across 320–768 px viewports and desktop |

### Process, Docs & Submission Deliverables

| Requirement | Status | Note |
| --- | --- | --- |
| Backend TDD (Red → Green → Refactor) | COMPLETE | Test commits precede feature commits for events & bookings; bug fix followed Red → Green |
| Frontend tests | PARTIAL | 46 tests pass cleanly, though initial UI tests were added after building the screens |
| Clean, well-commented code | COMPLETE | Layered architecture, clear JSDoc/inline comments, shared helpers |
| Meaningful Git commits with AI co-author trailers | PARTIAL | 34 of 35 commits have the AI trailer (initial manual `e2047d6` does not) |
| Comprehensive `README.md` with setup, screenshots, "My AI Usage" | COMPLETE | `README.md` + `screenshots/01`–`11` |
| Test report | COMPLETE | `TEST_REPORT.md` |
| Original AI sessions in `prompts/` | PARTIAL | `prompts/freebuff-prompts.txt` saves all 9 verbatim Freebuff prompts; full AI response exports from Freebuff/OpenCode can be added if your tools export them |
| Public GitHub repo & optional live deployment | COMPLETE | Pushed to `main` + deployed on Vercel & Render |

**Transparent Completion Score:**  
Out of 26 grouped checklist items (25 mandatory + 1 optional deployment): **23 Complete**, **3 Partial** (frontend Red-first order, 1 early commit without trailer, prompts-only vs full chat export in `prompts/`), **0 Missing**.  
Strict mandatory score: `22 / 25` (**88%**); weighted (partial = 0.5): `23.5 / 25` (**94%**).

---

## 3. Complete API Documentation

Base URL (local): `http://127.0.0.1:5000`  
All errors follow one predictable format:
`{ "error": { "message": "...", "details": ["..."] } }` (`details` is included for validation errors).

| Method | Endpoint | Auth | Admin | Request Body / Query | Success Response | Main Errors |
| --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | No | No | — | `200` `{ status: "ok", service }` | — |
| `POST` | `/api/auth/register` | No | No | `{ name, email, password }` | `201` `{ user }` (no password) | `400` validation, `409` duplicate email |
| `POST` | `/api/auth/login` | No | No | `{ email, password }` | `200` `{ user, token }` | `400` validation, `401` invalid credentials |
| `GET` | `/api/events` | No | No | `?page&limit` | `200` `{ events, pagination }` | `400` invalid page/limit |
| `GET` | `/api/events/search` | No | No | `?name&venue&category&startDate&endDate&minPrice&maxPrice&page&limit` | `200` `{ events, pagination }` | `400` invalid filter/range |
| `GET` | `/api/events/:id` | No | No | — | `200` `{ event }` | `400` bad ID, `404` not found |
| `POST` | `/api/events` | Yes | Yes | `{ name, eventCode, venue, category, dateTime, ticketPrice, seatsAvailable }` | `201` `{ event }` | `400` validation, `401`, `403`, `409` duplicate code |
| `PUT` | `/api/events/:id` | Yes | Yes | Any subset of event fields | `200` `{ event }` | `400`, `401`, `403`, `404`, `409` duplicate code |
| `DELETE` | `/api/events/:id` | Yes | Yes | — | `200` `{ message, eventId }` | `400`, `401`, `403`, `404`, `409` confirmed bookings exist |
| `POST` | `/api/events/:id/add-seats` | Yes | Yes | `{ seats }` (integer >= 1) | `200` `{ event }` | `400`, `401`, `403`, `404` |
| `POST` | `/api/events/:id/book` | Yes | No | `{ tickets }` (integer >= 1) | `201` `{ booking }` | `400`, `401`, `404`, `409` started / not enough seats |
| `GET` | `/api/bookings/me` | Yes | No | — | `200` `{ bookings }` | `401` |
| `POST` | `/api/bookings/:id/cancel` | Yes | No | — | `200` `{ booking }` | `400`, `401`, `403` not owner, `404`, `409` already cancelled / started |

---

## 4. Database Design & How Seat Safety Works

### Collections
1. **User (`models/User.js`)**: `name`, `email` (unique, lowercase), `password` (`select: false`, hashed with bcrypt cost 10 in a `pre('save')` hook), `role` (`'user'` | `'admin'`, defaults to `'user'`).
2. **Event (`models/Event.js`)**: `name`, `eventCode` (trimmed, uppercased, **unique index**), `venue`, `category` (`concert` | `conference` | `sports` | `theatre`), `dateTime`, `ticketPrice` (>= 0), `seatsAvailable` (integer >= 0).
3. **Booking (`models/Booking.js`)**: `user` (ref `User`), `event` (ref `Event`), `tickets` (integer >= 1), `totalPrice` (price snapshot >= 0), `bookingDate`, `status` (`'confirmed'` | `'cancelled'`). Indexed on `{ user: 1, createdAt: -1 }` so "My bookings" loads newest-first quickly.

### Price Snapshots (Simple Example)
Suppose a concert costs **₹1,500** today and you book **2 tickets**. The server calculates `1500 * 2 = 3000` and saves `totalPrice: 3000` directly inside your `Booking` document. If the admin raises the ticket price to **₹2,500** next week, your existing booking receipt still shows **₹3,000** because it saved a copy of the total at booking time.

### How Transactions + Atomic Updates Prevent Overselling
If two people click **Book** at the exact same millisecond for the last seat:
- A naive "read seats -> check in JS -> save seats" approach would let both requests see `1 seat left` and oversell the event.
- Instead, `bookingService.bookTickets` runs inside a MongoDB transaction (`withTransaction`) and uses **one atomic conditional update**:
  ```js
  Event.findOneAndUpdate(
    { _id: eventId, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after', session }
  )
  ```
- MongoDB checks the condition and subtracts the seats in a single indivisible step. Only the first request wins; the second finds no match and gets a clear `409 Not enough seats available` error.
- If creating the `Booking` document fails for any reason, the transaction aborts and automatically rolls back the seat deduction.
- Cancellation works the same way in reverse: it atomically updates `status` only if `status === 'confirmed'`, then adds `booking.tickets` back to `Event.seatsAvailable` inside the same transaction so a double-click can never refund seats twice.

---

## 5. Test Report (Verified Results)

All tests below were executed after our final edits on this machine:

| Suite | Command | Total | Passed | Failed | Skipped | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Backend (Jest + Supertest) | `cd backend && npx jest --coverage --runInBand` | 84 | 84 | 0 | 0 | Uses 1-node `MongoMemoryReplSet`; **91.57% Stmts / 82.06% Branch / 94.52% Funcs / 91.71% Lines** |
| Frontend (Vitest + RTL) | `cd frontend && npm test` | 46 | 46 | 0 | 0 | Mocks `services/api.js` to test UI flows, validation, routes, and error states |
| Frontend Production Build | `cd frontend && npm run build` | — | Success | — | — | `130 modules transformed` in `7.68s` |

Breakdown by test file:
- **Backend (`84` tests):** `events.test.js` (34), `bookings.test.js` (27), `auth.test.js` (11), `authorization.test.js` (9), `health.test.js` (3). Includes concurrency race tests (10 parallel requests for 5 seats; 2 parallel cancels), transaction rollback tests, and the new date-only `endDate` inclusivity test.
- **Frontend (`46` tests):** `events.test.jsx` (14), `auth.test.jsx` (10), `admin.test.jsx` (9), `bookings.test.jsx` (7), `home.test.jsx` (6).

---

## 6. Security Audit

| Control | How It Is Enforced | Status |
| --- | --- | --- |
| Password hashing | `bcryptjs` (cost 10) in `User.js` `pre('save')` hook; `select: false` + `toJSON` removes password | Pass |
| JWT verification | `jwt.js` signs `sub` + `role`; `verifyToken` pins `HS256`; `authMiddleware.js` reloads the user from MongoDB on every request | Pass |
| Admin protection | `adminMiddleware.js` checks `req.user.role === 'admin'` from the database, never trusting client headers or registration payloads | Pass |
| Input validation | Dedicated validators (`authValidator`, `eventValidator`, `bookingValidator`) + Mongoose schema constraints | Pass |
| Secrets & `.env` | Read once in `config/env.js`; `.env` is in `.gitignore`; zero secrets committed | Pass |
| CORS | Strict allow-list via `CORS_ORIGIN` in `app.js` | Pass |
| Booking & cancel safety | Buyer taken from `req.user.id`; total calculated on backend; cancel verifies `booking.user === req.user.id` | Pass |
| Event deletion safety | `eventService.deleteEvent` refuses (`409`) to delete an event that has confirmed bookings | Pass |

**Remaining production hardening notes (beyond kata scope):**
- Tokens are stored in `localStorage` for simplicity; a large production system would add `httpOnly` cookies + CSRF protection, rate limiting on auth/booking routes, and pagination on `/api/bookings/me`.

---

## 7. Git Commit History

Chronological list of all 35 commits currently on `main`:

1. `e2047d6` — `first commit` *(initial README stub; predates AI work, no trailer)*
2. `58f486e` — `feat: add backend foundation with health check` *(AI trailer present)*
3. `44e1116` — `test: add registration, login and authorization tests` *(AI trailer present)*
4. `778fc2a` — `feat: add user model and auth endpoints` *(AI trailer present)*
5. `e0d175c` — `feat: add authentication and admin middleware` *(AI trailer present)*
6. `9405fcd` — `feat: add admin bootstrap script` *(AI trailer present)*
7. `ad16ea4` — `test: add failing tests for event management` *(AI trailer present)*
8. `6984e09` — `feat: add event model and request validation` *(AI trailer present)*
9. `faa8d7f` — `feat: add event endpoints for CRUD, search and add-seats` *(AI trailer present)*
10. `d1fbbfd` — `test: add booking and cancellation tests` *(AI trailer present)*
11. `6bef1c6` — `feat: add booking model and transaction helper` *(AI trailer present)*
12. `25dda1c` — `feat: add booking endpoints and event lookup by id` *(AI trailer present)*
13. `d825e4b` — `feat: add React, Vite and Tailwind frontend setup` *(AI trailer present)*
14. `2cc9417` — `feat: add shared UI components and authentication state` *(AI trailer present)*
15. `b9fabbe` — `feat: add login, registration and events pages` *(AI trailer present)*
16. `40ada23` — `feat: add my bookings and admin dashboard pages` *(AI trailer present)*
17. `4f8c70c` — `test: add frontend tests for the main user flows` *(AI trailer present)*
18. `68ac2fc` — `feat(ui): establish the ticket-office design system` *(AI trailer present)*
19. `1735841` — `feat(events): redesign the catalogue, cards and details view` *(AI trailer present)*
20. `1b2ad04` — `feat(ui): restyle authentication, bookings and admin screens` *(AI trailer present)*
21. `c2f8eb5` — `feat(assets): bundle season photography and interface icons` *(AI trailer present)*
22. `b7c52d8` — `fix(backend): validate configuration and harden auth and errors` *(AI trailer present)*
23. `76cc57b` — `fix(events): protect booked events and cover failure paths` *(AI trailer present)*
24. `1589059` — `docs: rewrite README for setup, architecture and AI usage` *(AI trailer present)*
25. `ccd6e1b` — `docs: add test report, final report and verification screenshots` *(AI trailer present)*
26. `34e1ff1` — `feat(home): group the season into category carousels` *(AI trailer present)*
27. `49f7ae1` — `test(home): cover category sections and carousel controls` *(AI trailer present)*
28. `16f2cf5` — `docs: document the category home page and refresh screenshots` *(AI trailer present)*
29. `64d2d1c` — `feat(ui): improve phone and tablet layout` *(AI trailer present)*
30. `facf02c` — `docs: record responsive checks and add mobile screenshots` *(AI trailer present)*
31. `be43635` — `docs: refresh reports to the final project state` *(AI trailer present)*
32. `358c70a` — `docs: update commit hashes after author fix` *(AI trailer present)*
33. `2bf0c0b` — `chore(deploy): add Vercel and Render configuration` *(AI trailer present)*
34. `0c5be27` — `docs: add demo account credentials to README` *(AI trailer present)*
35. `8cfcf7d` — `docs: record the live deployment URLs` *(AI trailer present)*

*(Local uncommitted updates are ready in the working tree for your review before committing.)*

---

## 8. README & Submission Check

- `README.md` includes project overview, live URLs, demo accounts, local setup steps, placeholder environment variables, full API table, test results, 11 screenshot links, and an honest "My AI Usage" section.
- `TEST_REPORT.md` matches the latest test runs.
- `prompts/freebuff-prompts.txt` holds all 9 verbatim prompts used during Freebuff sessions.
- No `.env`, database passwords, or JWT secrets appear in Git history.

---

## 9. Exact Commands to Run Locally

**Terminal 1 — Backend API (`http://127.0.0.1:5000`)**
```bash
cd backend
npm install        # first time only
cp .env.example .env   # add your MONGODB_URI and JWT_SECRET
npm start
```
Create an admin user (same terminal, once):
```powershell
$env:ADMIN_NAME="Event Admin"; $env:ADMIN_EMAIL="admin@eventhub.test"; $env:ADMIN_PASSWORD="AdminPass123"; node src/scripts/createAdmin.js
```

**Terminal 2 — Frontend (`http://127.0.0.1:5173`)**
```bash
cd frontend
npm install        # first time only
cp .env.example .env   # VITE_API_URL=http://127.0.0.1:5000
npm run dev
```

**Running Tests (any terminal):**
```bash
# Backend (84 tests + coverage)
cd backend
npx jest --coverage --runInBand

# Frontend (46 tests)
cd frontend
npm test
```

---

## 10. Interview Preparation (Simple, Human-Friendly Guide)

### 10.1 The 60-Second Pitch
"EventHub is a full-stack event ticket booking app built with Node.js, Express, MongoDB, and React. Visitors can browse upcoming concerts, conferences, sports, and theatre events and filter them by name, venue, category, date, or price. Logged-in users can book tickets and cancel them before an event starts, while admins can create, edit, delete events, and add seats. The hardest problem in ticketing is preventing two users from buying the same last seat at once—I solved that using MongoDB transactions and atomic conditional updates. The backend is backed by 84 automated tests and the frontend by 46 tests."

### 10.2 How Key Parts Work (In Plain English)

1. **Request Journey:** React calls a helper in `services/api.js` → Axios attaches the JWT token → Express checks the token (`authenticate`) and role (`requireAdmin` if needed) → the controller validates the input → the service talks to MongoDB → JSON comes back, or `errorHandler` formats any failure into `{ error: { message } }`.
2. **Auth & Why We Re-check the DB:** When a user registers, `role` is ignored and always saved as `'user'`, and `User.js` hashes the password automatically with `bcrypt` before saving. On login, we verify the password and return a JWT signed with `JWT_SECRET`. On every protected request, `authMiddleware.js` verifies the token and **fetches the user from MongoDB** so if an account is deleted or its role changes, it takes effect immediately.
3. **Why Event Search Never Shows Past Events & Escapes Regex:** `eventService.searchEvents` always clamps the lower date bound to `new Date()`, so expired events stay hidden from buyers (while remaining in the DB for old booking records). Search strings like `name` or `venue` are escaped with `escapeRegExp` first so typing symbols like `.*` or `(` cannot crash or abuse MongoDB's `$regex`.
4. **Atomic Seat Deduction & Transactions:** Instead of reading `seatsAvailable`, checking it in JavaScript, and then saving (which breaks under parallel traffic), we tell MongoDB: *"Only subtract `tickets` if `dateTime > now` AND `seatsAvailable >= tickets`."* Because MongoDB runs that check and subtraction as one indivisible step, 10 people racing for 5 seats will produce exactly 5 confirmed bookings and 0 seats left—never negative seats. Wrapping that and `Booking.create` inside `withTransaction` guarantees that if saving the booking fails, the seats roll back automatically.
5. **Safe Cancellation:** `cancelBooking` verifies that the caller owns the booking (`403` otherwise), that the event hasn't started yet (`409`), and atomically updates `status` from `'confirmed'` to `'cancelled'`. Because only one request can flip `'confirmed'` → `'cancelled'`, clicking Cancel twice quickly can never refund seats twice.
6. **TDD (Red → Green → Refactor):** For backend features and our final bug fix, I wrote the failing test first (Red), wrote the simplest code to make it pass (Green), and then cleaned up helpers and error handling while re-running the full suite (Refactor).

### 10.3 15 Likely Interview Questions & Clear Answers

1. **Why did you choose Express + MongoDB + React?**  
   JavaScript across both frontend and backend keeps the mental model consistent, Express lets us organize clean layers (routes, controllers, services, validators) without bloat, and MongoDB's document model + replica-set transactions fit events and bookings well.
2. **How do you prevent overselling tickets when two users click Book at the same time?**  
   We use `Event.findOneAndUpdate` with `seatsAvailable: { $gte: tickets }` and `$inc: { seatsAvailable: -tickets }` inside a MongoDB transaction. The check and decrement happen atomically in the database, not in JavaScript memory.
3. **Why is a simple `findById` -> `if (seats >= tickets)` -> `save()` unsafe?**  
   Two requests can both read `seats = 1` at the same time, both pass the `if` check in JavaScript, and both save, leaving `-1` seats.
4. **What happens if deducting seats succeeds, but creating the `Booking` document fails?**  
   Both operations share a Mongoose `session` inside `withTransaction`. Throwing an error aborts the transaction, and MongoDB rolls back the seat deduction.
5. **Why do you store `totalPrice` on the `Booking` instead of calculating it on the fly?**  
   As a price snapshot. If an admin changes an event's ticket price later, older bookings must still reflect what the user actually paid at booking time.
6. **How do you prevent a user from making themselves an admin during registration?**  
   `authValidator.js` ignores any `role` field in the request body, `User.js` defaults `role` to `'user'`, and `createAdmin.js` is the only script that creates or promotes an admin from server environment variables.
7. **Why does `authMiddleware` look up the user in MongoDB on every protected request?**  
   If a user's account was deleted or their role changed after a token was issued, reading from the DB catches it right away instead of blindly trusting the old JWT payload.
8. **What is the difference between `401` and `403` in your API?**  
   `401` means we don't know who you are (missing, invalid, or expired token, or wrong password). `403` means you are logged in, but you don't have permission (e.g., a normal user hitting an admin route or trying to cancel someone else's booking).
9. **How do you prevent someone from cancelling a booking twice to get double seats back?**  
   We use an atomic `Booking.updateOne({ _id, user, status: 'confirmed' }, { $set: { status: 'cancelled' } })`. Only one request can match `modifiedCount === 1`; a second request sees `0` and gets a `409` error without touching event seats.
10. **What happens if an admin tries to delete an event that already has confirmed bookings?**  
    `eventService.deleteEvent` checks `Booking.countDocuments({ event: id, status: 'confirmed' })` and rejects the deletion with `409 Conflict` so active user bookings are never orphaned.
11. **Why does your test suite use `MongoMemoryReplSet` instead of a regular standalone MongoDB memory server?**  
    MongoDB only supports multi-document transactions on a replica set. Starting a 1-node in-memory replica set lets us test real transactions and rollbacks locally without ever touching our Atlas database.
12. **How do you protect search against regex injection?**  
    Before passing `name` or `venue` into `$regex`, `escapeRegExp()` escapes special regex characters like `.`, `*`, `+`, `(`, and `$` so they are treated as plain text.
13. **What was a subtle search bug you caught and fixed?**  
    HTML `<input type="date">` sends date-only strings like `2027-01-20`, which JavaScript parses as midnight (`00:00:00Z`), accidentally hiding events later that same day. We updated `eventValidator.js` so date-only `endDate` strings expand to `23:59:59.999Z`.
14. **How does the frontend stay in sync when a token expires?**  
    An Axios response interceptor in `services/api.js` watches for `401` responses (outside `/api/auth/login`) and triggers the `AuthContext` logout handler automatically.
15. **What would you improve next if you had more time?**  
    Move the JWT from `localStorage` into `httpOnly` cookies with CSRF protection, add rate limiting on login/booking endpoints, and add pagination to `/api/bookings/me`.

---

## 11. Final Summary

- **Completion:** Backend, frontend, tests, live deployment, screenshots, and documentation are complete and verified (`84/84` backend tests, `46/46` frontend tests, `130`-module production build).
- **Mandatory item to double-check:** `prompts/freebuff-prompts.txt` now contains all 9 verbatim Freebuff prompts; if your AI tools let you export full conversation logs (including AI responses), drop those files into `prompts/` too before submitting.
- **Ready to commit & push?** Once you review the local changes and give the word, we can commit them cleanly and push to GitHub.
- **Top 5 things to know cold for your interview:**
  1. Why an atomic conditional `findOneAndUpdate` beats read-check-write for seat inventory.
  2. How MongoDB transactions tie seat changes and booking records together with automatic rollback.
  3. Why `authMiddleware` reloads the user from MongoDB instead of trusting JWT claims alone.
  4. Why `totalPrice` is saved as a snapshot on `Booking` and calculated only on the backend.
  5. How `cancelBooking` verifies ownership, checks the event start time, and prevents double-cancellation atomically.
