# EventHub — Event Ticket Booking System

A full-stack event ticket booking application. Admins publish events. Visitors
browse and search them. Signed-in users book seats and cancel their own
bookings. MongoDB transactions protect the seat count, so two people can never
take the same last seat.

Built as the Incubyte "Event Ticket Booking System" TDD kata.

---

## Live deployment

| Part | URL |
| --- | --- |
| Frontend (Vercel) | https://kata-tan.vercel.app |
| API (Render) | https://event-management-6w72.onrender.com |
| Health check | https://event-management-6w72.onrender.com/api/health |

The demo accounts below work on the live site. The backend runs on Render's free
plan, which sleeps after 15 minutes of inactivity, so the first request after a
pause can take 30–60 seconds to wake the service. The `304 Not Modified`
responses in the browser network tab are normal HTTP caching, not errors.

---

## Table of contents

- [Live deployment](#live-deployment)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Demo accounts](#demo-accounts)
- [Installation and setup](#installation-and-setup)
- [Environment variables](#environment-variables)
- [API documentation](#api-documentation)
- [Business rules](#business-rules)
- [Testing](#testing)
- [Deployment](#deployment)
- [Screenshots](#screenshots)
- [Project structure](#project-structure)
- [Security notes](#security-notes)
- [My AI Usage](#my-ai-usage)

---

## Features

**Authentication**

- Register with name, email and password. Passwords are hashed with bcrypt and
  never returned by the API.
- Log in with email and password and receive a signed JWT.
- Protected routes for bookings, and admin-only routes for event management.

**Event management**

- Public list of upcoming events (past events are hidden).
- Home page groups the season into concerts, conferences, sport and theatre, with
  a category carousel and a separate page for each category.
- Single event details.
- Search by partial name and venue, case-insensitive.
- Filter by category, date range and ticket price range. Filters combine.
- Admins can create, update and delete events, and add seats.
- Event codes are unique and stored in upper case.

**Booking**

- A signed-in user books a whole number of tickets.
- The server checks that the event has not started and that enough seats remain.
- The total price is calculated on the server and stored with the booking, so a
  later price change does not alter an old bill.
- One MongoDB transaction deducts the seats and creates the booking.

**Cancellation**

- Only the booking owner can cancel.
- Only a confirmed booking can be cancelled, and only before the event starts.
- The exact number of tickets goes back to the event in the same transaction.
- A second cancellation is rejected, so seats are never restored twice.

**My bookings**

- Each user sees only their own bookings, newest first, with event details,
  ticket count, total price, booking date and status.

**Responsive interface**

- Usable from 320 px phones through tablets and desktop.
- Navigation moves to a second row on small screens, forms and filters stack,
  and guest sign-in stays visible.
- Event rails scroll horizontally with touch and snap points; the category
  carousel supports swipe as well as its arrows and dots.

**Admin dashboard**

- Create, edit and delete events.
- Add seats to an event.
- Every admin action also checks the role on the server.

---

## Tech stack

| Layer    | Tools                                                        |
| -------- | ------------------------------------------------------------ |
| Backend  | Node.js, Express 5, JavaScript, Mongoose, MongoDB Atlas      |
| Auth     | JSON Web Tokens, bcryptjs                                     |
| Frontend | React 19, Vite, JavaScript, Tailwind CSS 4, React Router, Axios |
| Tests    | Jest, Supertest, mongodb-memory-server (backend); Vitest, React Testing Library (frontend) |

---

## Architecture

### Backend

The backend is a layered Express app. Each layer has one job:

```
backend/src/
  config/       env.js (one place that reads process.env), db.js (connection)
  models/       User, Event, Booking (Mongoose schemas and rules)
  validators/   authValidator, eventValidator, bookingValidator
  services/     business logic (auth, events, bookings)
  controllers/  reads the request, calls a service, sends the response
  routes/       URL -> middleware -> controller
  middleware/   authenticate, requireAdmin, errorHandler, notFoundHandler
  utils/        AppError, jwt, withTransaction
  scripts/      createAdmin.js (create or promote an admin)
```

A request flows like this:

```
route -> middleware (token, role) -> controller (validate) -> service (database) -> JSON
```

Errors always leave the API in the same shape:

```json
{ "error": { "message": "Validation failed", "details": ["Name is required"] } }
```

### Database models

**User** — `name`, `email` (unique, lower case), `password` (bcrypt hash,
`select: false`), `role` (`user` | `admin`).

**Event** — `name`, `eventCode` (unique index, upper case), `venue`,
`category` (`concert` | `conference` | `sports` | `theatre`), `dateTime`,
`ticketPrice`, `seatsAvailable`, timestamps.

**Booking** — `user` (ref User), `event` (ref Event), `tickets`, `totalPrice`
(price snapshot), `bookingDate`, `status` (`confirmed` | `cancelled`),
timestamps. Indexed on `{ user, createdAt }` for "my bookings".

### Booking transaction and seat management

Booking uses one atomic conditional update plus a transaction:

```js
Event.findOneAndUpdate(
  { _id: eventId, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
  { $inc: { seatsAvailable: -tickets } },
  { session, returnDocument: 'after' }
);
```

MongoDB checks "enough seats and event is in the future" and changes the number
in one operation. Two concurrent requests can never both pass the check. The
booking document is created in the same session. If creating it fails, the
transaction aborts and the seats come back.

Cancellation flips `status` only when it is still `confirmed`, then adds the
tickets back in the same transaction. The conditional update makes a double
cancel impossible, even with two requests at the same moment.

### Frontend

```
frontend/src/
  components/   Button, Field, Alert, EventCard, CategoryCarousel, EventRail, Modal, Navbar, Layout, ...
  pages/        Home, Events, CategoryEvents, EventDetails, Login, Register, MyBookings, AdminDashboard, NotFound
  context/      AuthContext (user, token, login, register, logout)
  hooks/        useAuth
  routes/       ProtectedRoute, AdminRoute
  services/     api.js (one Axios client + API groups)
  utils/        date, currency and category-image helpers
  test/         Vitest setup, helpers and five test files
```

- One Axios instance with `baseURL` from `VITE_API_URL`.
- A request interceptor adds `Authorization: Bearer <token>`.
- A response interceptor logs the user out on a 401 (except on the login call).
- React Router guards the booking and admin pages. The backend still enforces
  the real rules; the guards only improve the experience.

---

## Prerequisites

- Node.js 20 or newer (tested with Node 22).
- npm 10 or newer.
- A MongoDB deployment. MongoDB Atlas works, and a local MongoDB replica set
  also works.
- Transactions need a replica set. Atlas provides one by default.

---

## Demo accounts

These credentials are for the assignment demo only.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@eventhub.test` | `AdminPass123` |
| User | `aayush@example.com` | `Password123` |

The admin is created by the script in
[Create an admin](#2-create-an-admin). The user account is created through the
registration form, or already exists in the local demo database.

> Change these credentials before using the application for anything other than
> a demo.

---

## Installation and setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set at least:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/event-ticket-booking
JWT_SECRET=<a long random string>
PORT=5000
CORS_ORIGIN=http://127.0.0.1:5173,http://localhost:5173
```

Start the API:

```bash
npm start
```

The API listens on `http://127.0.0.1:5000`. A health check is at
`GET /api/health`.

### 2. Create an admin

Registration always creates a normal `user`. To make an admin, run the script
with the admin values in the environment:

```bash
cd backend
ADMIN_NAME="Event Admin" \
ADMIN_EMAIL="admin@eventhub.test" \
ADMIN_PASSWORD="AdminPass123" \
node src/scripts/createAdmin.js
```

On PowerShell:

```powershell
$env:ADMIN_NAME="Event Admin"
$env:ADMIN_EMAIL="admin@eventhub.test"
$env:ADMIN_PASSWORD="AdminPass123"
node src/scripts/createAdmin.js
```

If the email already exists, the script promotes that user to admin.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://127.0.0.1:5173`.

`frontend/.env` needs one value:

```
VITE_API_URL=http://127.0.0.1:5000
```

---

## Environment variables

### Backend (`backend/.env`)

| Name            | Required | Example                        | Purpose                              |
| --------------- | -------- | ------------------------------ | ------------------------------------ |
| `MONGODB_URI`   | yes      | `mongodb+srv://...`            | Database connection string           |
| `JWT_SECRET`    | yes      | `replace-with-random-secret`   | Signs and verifies tokens            |
| `JWT_EXPIRES_IN`| no       | `1d`                           | Token lifetime                       |
| `PORT`          | no       | `5000`                         | API port                             |
| `CORS_ORIGIN`   | no       | `http://127.0.0.1:5173`        | Browser origins allowed, comma-separated |

### Frontend (`frontend/.env`)

| Name           | Required | Example                 | Purpose            |
| -------------- | -------- | ----------------------- | ------------------ |
| `VITE_API_URL` | no       | `http://127.0.0.1:5000` | Backend base URL   |

Real secrets are never committed. `.env` files are ignored by Git; only
`.env.example` files are in the repository.

---

## API documentation

Base URL: `http://127.0.0.1:5000`. All bodies are JSON.

| Method | Route                        | Auth  | Admin | Body / query                                                                 | Success |
| ------ | ---------------------------- | ----- | ----- | ---------------------------------------------------------------------------- | ------- |
| GET    | `/api/health`                | no    | no    | —                                                                            | 200     |
| POST   | `/api/auth/register`         | no    | no    | `{ name, email, password }`                                                  | 201 `{ user }` |
| POST   | `/api/auth/login`            | no    | no    | `{ email, password }`                                                        | 200 `{ user, token }` |
| GET    | `/api/events`                | no    | no    | `?page&limit`                                                                | 200 `{ events, pagination }` |
| GET    | `/api/events/:id`            | no    | no    | —                                                                            | 200 `{ event }` |
| GET    | `/api/events/search`         | no    | no    | `?name&venue&category&startDate&endDate&minPrice&maxPrice&page&limit`         | 200 `{ events, pagination }` |
| POST   | `/api/events`                | yes   | yes   | `{ name, eventCode, venue, category, dateTime, ticketPrice, seatsAvailable }` | 201 `{ event }` |
| PUT    | `/api/events/:id`            | yes   | yes   | Any of the event fields                                                       | 200 `{ event }` |
| DELETE | `/api/events/:id`            | yes   | yes   | —                                                                            | 200 `{ message, eventId }` |
| POST   | `/api/events/:id/add-seats`  | yes   | yes   | `{ seats }`                                                                  | 200 `{ event }` |
| POST   | `/api/events/:id/book`       | yes   | no    | `{ tickets }`                                                                | 201 `{ booking }` |
| GET    | `/api/bookings/me`           | yes   | no    | —                                                                            | 200 `{ bookings }` |
| POST   | `/api/bookings/:id/cancel`   | yes   | no    | —                                                                            | 200 `{ booking }` |

**Status codes used**

| Code | Meaning                                                              |
| ---- | -------------------------------------------------------------------- |
| 400  | Validation failed, or a malformed id                                 |
| 401  | No token, invalid token, expired token, wrong credentials            |
| 403  | Logged in, but not the owner or not an admin                         |
| 404  | Event or booking not found                                           |
| 409  | Duplicate email or event code, not enough seats, event started, already cancelled |
| 500  | Unexpected server error (details are logged, not sent)               |

### Examples

Register:

```bash
curl -X POST http://127.0.0.1:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Aayush","email":"aayush@example.com","password":"Password123"}'
```

Log in:

```bash
curl -X POST http://127.0.0.1:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"aayush@example.com","password":"Password123"}'
```

Search with several filters:

```bash
curl "http://127.0.0.1:5000/api/events/search?name=rock&venue=hyderabad&category=concert&minPrice=500&maxPrice=2000"
```

Create an event (admin):

```bash
curl -X POST http://127.0.0.1:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin token>" \
  -d '{"name":"Sunburn Rock Night","eventCode":"ROCK-001","venue":"Hyderabad Arena","category":"concert","dateTime":"2027-01-20T19:00:00.000Z","ticketPrice":1500,"seatsAvailable":100}'
```

Book two tickets:

```bash
curl -X POST http://127.0.0.1:5000/api/events/<event id>/book \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <user token>" \
  -d '{"tickets":2}'
```

---

## Business rules

- **Unique event code.** Checked before saving and protected by a unique index.
  Codes are upper case, so `rock-001` clashes with `ROCK-001`.
- **Ticket count.** Whole number, at least 1, at most the seats available.
- **No past bookings.** An event that has started cannot be booked.
- **Price snapshot.** `totalPrice` is stored when the booking is made.
- **Ownership.** Only the booking owner can cancel.
- **Cancellation window.** Only before the event starts, and only once.
- **Seat safety.** All seat changes inside the transaction use conditional
  updates, so concurrency cannot oversell or restore twice.

---

## Testing

### Backend

```bash
cd backend
npm test
```

The backend tests use `mongodb-memory-server`, not Atlas data. The test helper
starts a one-node in-memory replica set, because transactions need one.

Actual result:

```
PASS tests/events.test.js
PASS tests/bookings.test.js
PASS tests/auth.test.js
PASS tests/authorization.test.js
PASS tests/health.test.js
Test Suites: 5 passed, 5 total
Tests:       84 passed, 84 total
```

### Frontend

```bash
cd frontend
npm test
```

Actual result:

```
✓ src/test/events.test.jsx (14 tests)
✓ src/test/admin.test.jsx (9 tests)
✓ src/test/auth.test.jsx (10 tests)
✓ src/test/bookings.test.jsx (7 tests)
✓ src/test/home.test.jsx (6 tests)
Test Files  5 passed (5)
     Tests  46 passed (46)
```

Build check:

```bash
cd frontend
npm run build
```

Actual result: `130 modules transformed`, built successfully in ~8 seconds.

The full results, including the regression tests for the disabled **Book**
button, date-only search filtering, modal error handling and protected event
deletion, are in [TEST_REPORT.md](TEST_REPORT.md).

### Live end-to-end check

A temporary script (not committed) ran 38 checks against the running API and a
local replica set with seeded data. Result: `38 passed, 0 failed`. It covered
registration, duplicate email, login, both authorization levels, listing, all
search filters, duplicate event code, event update/delete, add seats, booking,
invalid and excessive ticket counts, past events, my-bookings isolation,
ownership checks on cancel, double cancel, and two concurrency races (5 seats
with 10 parallel bookings; two parallel cancellations).

---

## Deployment

The two applications deploy separately:

| Part | Host | Why |
| --- | --- | --- |
| Frontend | **Vercel** | Static React build, served from the CDN |
| Backend | **Render** | Long-running Express server with a persistent MongoDB connection |
| Database | **MongoDB Atlas** | Managed replica set, required for transactions |

The API is not deployed on Vercel. It is a long-running server with a persistent
database connection and transactions, which does not fit a serverless function
without a rewrite.

### 1. Database: MongoDB Atlas

Create a free cluster and copy the connection string. Transactions need a
replica set, and Atlas provides one by default.

- Create a database user with read/write access.
- In **Network Access**, allow Render's outbound traffic. Free Render services do
  not have fixed IPs, so a quick demo can use `0.0.0.0/0`; tighten it later.

### 2. Backend: Render

The repository contains `render.yaml`, so either:

- Render Dashboard → **New** → **Blueprint**, select this repo, and apply it, or
- create a **New Web Service** manually with:

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Set these environment variables in the Render dashboard:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | your Atlas connection string |
| `JWT_SECRET` | a long random string |
| `JWT_EXPIRES_IN` | `1d` |
| `CORS_ORIGIN` | your Vercel URL, for example `https://eventhub.vercel.app` |

Render supplies `PORT`, which the app reads from the environment. The free plan
sleeps after 15 minutes of inactivity, so the first request after a pause can
take about a minute.

### 3. Frontend: Vercel

Import the repository and set:

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment variable | `VITE_API_URL=https://<your-service>.onrender.com` |

`frontend/vercel.json` rewrites every path to `index.html`, so opening
`/events/<id>` directly does not return a 404.

### 4. After the first deploy

1. Open `https://<your-service>.onrender.com/api/health` and check for
   `{ "status": "ok" }`.
2. Put the final Vercel domain in `CORS_ORIGIN` on Render, then redeploy the
   backend. Add preview domains as extra comma-separated entries if needed.
3. Vite inlines `VITE_API_URL` at build time. If the backend URL changes, update
   the variable on Vercel and redeploy the frontend.
4. The Atlas database starts empty. Create the admin with the script from
   [Installation and setup](#installation-and-setup) using the credentials from
   [Demo accounts](#demo-accounts), run locally with `MONGODB_URI` pointing at
   Atlas, or add events through the admin screen.

---

## Screenshots

All screenshots are from the running application with demo data on a local
MongoDB replica set.

### Home page and category carousel

![Home page with category carousel](screenshots/08-home.png)

### Category page

![Concerts category page](screenshots/09-category-concerts.png)

### Mobile home page

![Mobile home page](screenshots/10-mobile-home.png)

### Tablet admin dashboard

![Tablet admin dashboard](screenshots/11-tablet-admin.png)

### Login

![Login page](screenshots/01-login.png)

### Registration

![Registration page](screenshots/02-register.png)

### Upcoming events and filters

![Events listing](screenshots/03-events.png)

### Event details and booking

![Event details and booking form](screenshots/04-event-details.png)

### My bookings

![My bookings page](screenshots/05-my-bookings.png)

### Admin dashboard

![Admin dashboard](screenshots/06-admin-dashboard.png)

### Live event-page check

An event created through the admin screen was opened in a headless browser to
verify the details page, booking form and image loading with no console errors.
The results are recorded in [TEST_REPORT.md](TEST_REPORT.md).

![Live event details](screenshots/07-event-details-live.png)

---

## Project structure

```
.
├── backend/
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   ├── .env.example
│   ├── vercel.json
│   ├── vite.config.js
│   └── package.json
├── screenshots/
├── prompts/
├── render.yaml
├── README.md
└── .gitignore
```

`frontend/` and `backend/` are independent applications. Each has its own
`package.json`, lockfile, environment example, source tree and test suite. There
is no shared source and no cross-import between them; the only contract is the
HTTP API.

---

## Security notes

- Passwords are hashed with bcrypt (cost 10) in a Mongoose `pre('save')` hook,
  so no code path can store a plain password.
- The password field is `select: false` and removed from JSON.
- The JWT is verified on every protected request. The user is then loaded from
  the database, so a token cannot grant a role by itself and a deleted user is
  rejected at once.
- Admin rights come from the stored `role`, never from the request body or the
  token claim. Registration ignores any `role` sent by the client.
- The booking owner comes from the token, not from the request body.
- The booking price is calculated on the server from the event's current price.
  Client-supplied `totalPrice`, `user` or `status` are ignored.
- Seat changes use atomic conditional updates inside transactions. A failure
  aborts the transaction.
- CORS allows only the origins listed in `CORS_ORIGIN`.
- Validation runs before the database, and the model rules and indexes are the
  last guard.
- Errors sent to the client never include database details. Unknown errors are
  logged on the server.
- `.env` is ignored by Git, and no secrets are in the repository or in the test
  fixtures.

---

## My AI Usage

I used **AI coding agents (Freebuff / Codebuff)** during this project. Most of
the code was generated with AI help, and I reviewed it stage by stage. I did not
write every line by hand. The final requirements audit, light-theme UI redesign
and code hardening were done with **OpenCode (DeepSeek V4.1 Flash)**.

**How I used it**

- **Planning.** I used the agent to break the assignment into stages: backend
  foundation, authentication, events, bookings, frontend, submission.
- **Implementation.** The agent wrote the initial models, validators, services,
  controllers, routes, middleware, React pages and components from my prompts.
  I decided the stage boundaries and asked for one layer at a time.
- **Testing.** I asked for tests before implementation in the backend stages. I
  ran the suites myself and checked the actual pass and fail output. The frontend
  tests were written after the UI in one pass, so those tests did not start from
  a red run.
- **Debugging.** Real problems the agent found and fixed:
  - Jest and the MongoDB driver failed on a dynamic `import('os')`. Fixed with a
    test-only `runtimeAdapters` option.
  - Transactions need a replica set. The test database was changed from a
    standalone server to a one-node in-memory replica set.
  - A stale backend process held port 5000, so new routes looked missing. I
    stopped it and checked again.
  - One of my test expectations was wrong (seat arithmetic after two bookings).
    The test was corrected, not the code.
- **Verification.** I ran all backend and frontend tests, a production build, a
  38-check live API script, and a browser check of the main screens. The
  screenshots in this README are real captures of the running app.

**Where I made the calls**

- I chose the stack details, the commit boundaries and the order of work.
- I approved each stage before committing.
- I rejected scope I did not want (for example, no new features beyond the
  assignment).
- I checked that secrets stay in `.env` and that the test database never touches
  Atlas.

**What I learned**

- AI is fast for boilerplate and structure, but its output still needs tests and
  a careful reading. The transaction and concurrency code only became
  trustworthy after targeted tests ran.
- Small, staged prompts give cleaner code than one large prompt.
- Commit messages and the AI co-author trailer must be checked by hand.

**Limitations I saw**

- AI sometimes produced code that looked right but had a small arithmetic or
  configuration mistake. Test runs caught these.
- AI could not run my browser for me; visual checks and screenshots needed
  manual review.
- AI does not know the assignment rules unless they are given. I re-read the PDF
  at each stage.

Every commit that used AI help includes an AI co-author trailer (such as
`Co-authored-by: Codebuff <noreply@codebuff.com>`), and the original prompts
from the Freebuff sessions are saved in [prompts/freebuff-prompts.txt](prompts/freebuff-prompts.txt).
