# Test Report

**Project:** EventHub — Event Ticket Booking System
**Date:** 12 December 2026
**Environment:** Windows, Node.js v22.16.0, npm
**Reporter:** Project author

All figures below are copied from actual command output produced on this machine.
No tests are skipped, and backend coverage was measured directly with Jest.

---

## 1. Summary

| Suite | Command | Result |
| --- | --- | --- |
| Backend | `npx jest --coverage --runInBand` (in `backend/`) | **5 suites, 84 tests passed, 0 failed** (91.57% statements) |
| Frontend | `npm test` (in `frontend/`) | **5 files, 46 tests passed, 0 failed** |
| Production build | `npm run build` (in `frontend/`) | **Success**, 130 modules transformed |
| Live UI check | Event details page for `DIW-4353` | **Passed**, no console or network errors |
| Home and category pages | `/` and `/categories/concert` | **Passed**, carousel, category images, no console errors |
| Responsive layout | 320, 390, 640 and 768 px widths | **Passed**, no horizontal overflow; guest sign-in visible |
| Live deployment | Vercel frontend, Render API, Atlas database | **Passed**, health, CORS, preflight and both demo logins verified |

Backend suite time: **81.9 s** (with coverage). Frontend suite time: **34.8 s**
including Vitest environment setup.

The backend tests run against a one-node in-memory MongoDB replica set created
by `mongodb-memory-server`. A replica set is required because bookings and
cancellations use transactions. No test reads or writes the Atlas database.

---

## 2. Backend results

Command:

```bash
cd backend
npx jest --coverage --runInBand
```

Output:

```
PASS tests/events.test.js (29.106 s)
PASS tests/bookings.test.js (32.688 s)
PASS tests/auth.test.js (10.141 s)
PASS tests/authorization.test.js (6.114 s)
PASS tests/health.test.js

All files | 91.57 % Stmts | 82.06 % Branch | 94.52 % Funcs | 91.71 % Lines

Test Suites: 5 passed, 5 total
Tests:       84 passed, 84 total
Snapshots:   0 total
Time:        81.885 s
Ran all test suites.
```

Suites:

| File | Tests | Area |
| --- | --- | --- |
| `tests/auth.test.js` | 11 | Registration, login, validation, duplicate email, password handling |
| `tests/authorization.test.js` | 9 | Missing/invalid tokens, admin-only routes, deleted users |
| `tests/events.test.js` | 34 | Create/list/search/update/delete events, pagination, filters, date-only `endDate` inclusivity, unique codes, seat additions, protected deletion |
| `tests/bookings.test.js` | 27 | Booking, ticket limits, past events, price snapshot, ownership, cancellation, double cancellation, concurrency |
| `tests/health.test.js` | 3 | Health endpoint, JSON 404 shape, malformed JSON body |

Regression tests added in the final passes:

- Filtering with a date-only `endDate` (`YYYY-MM-DD`) includes events taking
  place later that day rather than cutting off at midnight.
- An event with a confirmed booking cannot be deleted (409), while an event
  without bookings can still be deleted.
- The event code uniqueness guard still returns a clear 409.
- Malformed JSON returns a 400 with a clear message instead of a server error.
- All earlier booking and cancellation tests continue to pass after the
  transaction and middleware hardening.

---

## 3. Frontend results

Command:

```bash
cd frontend
npm test
```

Output:

```
✓ src/test/events.test.jsx (14 tests)
✓ src/test/admin.test.jsx (9 tests)
✓ src/test/auth.test.jsx (10 tests)
✓ src/test/bookings.test.jsx (7 tests)
✓ src/test/home.test.jsx (6 tests)
Test Files  5 passed (5)
     Tests  46 passed (46)
```

Coverage by page:

| Area | What is checked |
| --- | --- |
| Home | Four category sections, category carousel controls, category links, category-specific images |
| Category page | Filtered category listing, search parameters, unknown-category state |
| Events | API list, loading, empty, error, search filters, pagination parameters, **enabled Book button**, **disabled Book button when sold out**, **disabled Book button when started** |
| Event details | Quantity input, estimated total, invalid quantity blocking, successful booking and refresh, backend error, guest sign-in prompt, started event |
| My bookings | Booking details, status, cancel flow, cancellation errors |
| Admin | Create validation, create, backend error, edit, delete confirmation, add seats, invalid seat quantity, modal error feedback on failed seat addition |
| Authentication | Login validation, session storage, wrong credentials, registration validation, password rules, no role escalation |

No frontend coverage percentage is claimed because a frontend coverage provider
package is not installed.

---

## 4. Production build

Command:

```bash
cd frontend
npm run build
```

Output:

```
✓ 130 modules transformed.
dist/index.html                   1.01 kB │ gzip:   0.54 kB
dist/assets/index-4aV6Qaqv.css   41.66 kB │ gzip:   7.75 kB
dist/assets/index-BjBXPiAW.js   388.40 kB │ gzip: 121.02 kB
✓ built in 7.68s
```

---

## 5. Assignment requirement check

### Backend API

| Requirement | Status | Evidence |
| --- | --- | --- |
| Node.js + Express | Done | `backend/src` |
| Persistent database | Done | MongoDB via Mongoose |
| Register and login | Done | `POST /api/auth/register`, `POST /api/auth/login` |
| JWT authentication | Done | Bearer token middleware; HS256 pinned on verify |
| Admin-only event create/update/delete | Done | `authenticate` + `requireAdmin` |
| List upcoming events | Done | `GET /api/events` |
| Search by name, venue, category, date and price | Done | `GET /api/events/search` |
| Book tickets | Done | `POST /api/events/:id/book` |
| Add seats | Done | `POST /api/events/:id/add-seats` |
| My bookings | Done | `GET /api/bookings/me` |
| Cancel own booking before start | Done | `POST /api/bookings/:id/cancel` |
| Unique event code | Done | Validator, service check, unique index, clear 409 |
| Ticket count rules | Done | Validator, model rules, conditional atomic update |
| No past-event bookings | Done | Date check in the atomic booking filter |
| Booking record fields | Done | User, event, tickets, total price, booking date, status |
| Cancellation rules | Done | Ownership, time window, single cancellation, seats restored |

### Frontend

| Requirement | Status | Evidence |
| --- | --- | --- |
| React SPA with Tailwind | Done | `frontend/src`, Tailwind v4 |
| Registration and login forms | Done | `Login.jsx`, `Register.jsx` |
| Homepage with upcoming events | Done | `Events.jsx` |
| Search and filter | Done | Name, venue, category, date range, price range |
| Book button with quantity choice | Done | Card button opens details; details page selects quantity |
| Book button disabled when sold out or started | Done | `EventCard.jsx`, covered by 3 tests |
| My bookings with cancel | Done | `MyBookings.jsx` |
| Admin add/update/delete and add seats | Done | `AdminDashboard.jsx` |
| Responsive, visually considered design | Done | Light ticket-office theme, bundled photography |

### Process and deliverables

| Requirement | Status | Note |
| --- | --- | --- |
| Tests before implementation | Partly | Backend was built test-first; frontend tests were added after the UI |
| Clean code and comments | Done | Layered backend, small components, shared utilities |
| Git history with descriptive messages | Done | 35 commits on `main` (plus local uncommitted fixes ready for review) |
| AI co-author trailers | Done for AI-assisted commits | Verified with `git log`; initial `e2047d6` has none |
| README with setup and "My AI Usage" | Done | `README.md` |
| Screenshots | Done | `screenshots/01`–`11`, covering desktop, mobile and tablet |
| Test report | Done | This file |
| Original AI session exports in `prompts/` | **Partial — prompts saved** | `prompts/freebuff-prompts.txt` stores all 9 verbatim Freebuff prompts; add exported full chat logs (including AI replies) if available from your AI tools. |
| Optional live deployment | Done | Frontend https://kata-tan.vercel.app · API https://event-management-6w72.onrender.com |

---

## 6. Live UI verification

A real event created through the admin screen was checked in a headless Chrome
session against the running frontend and API.

| Item | Value |
| --- | --- |
| URL | `http://127.0.0.1:5173/events/6b1c082069a82901de3c0b5e` |
| Event | **Diwali Celeb** (`DIW-4353`) |
| Venue / category | Malpura / concert |
| Date and time shown | 12 December 2026 at 7:56 pm (IST) |
| Price | ₹200.00 |
| Seats available | 1 |
| Screenshot | `screenshots/07-event-details-live.png` |

Checks performed and observed:

- The page returned HTTP 200 and rendered the heading **Diwali Celeb**.
- The card on `/events` showed an enabled **Book** button; clicking it navigated
  to `/events/6b1c082069a82901de3c0b5e` and rendered the details page with the
  booking form.
- Reference `DIW-4353`, venue, date, price, seat count and category matched the
  API response.
- The booking panel rendered **Number of tickets**, limited to a maximum of 1,
  with an estimated total of ₹200.00 and an enabled **Confirm booking** button.
- The category image loaded successfully from `/images/concert-alt.jpg`
  (1200 px natural width).
- No console errors, uncaught exceptions or failed image requests were recorded.
- No booking, cancellation or other data change was made during this check.

The events listing and admin screenshots were also regenerated after this event
was added, so `03-events.png` and `06-admin-dashboard.png` now show all
**7 upcoming events**.

### Home and category pages

The new home page and one category page were checked in the same headless
browser.

| Item | Value |
| --- | --- |
| Home | `http://localhost:5173/` |
| Category page | `http://localhost:5173/categories/concert` |
| Carousel | 4 slides, **Concerts** selected first; **Next category** moved to **Conferences** and its link pointed to `/categories/conference` |
| Category sections | **Concerts programme**, **Conferences programme**, **Sport programme**, **Theatre programme** |
| Category images | `/images/concert.jpg`, `/images/conference.jpg`, `/images/sports.jpg`, `/images/theatre.jpg`, all 1200 px wide |
| Events shown | 7 across the four sections |
| Category page | Heading **Concerts**, breadcrumb `Home / Events / Concerts`, 3 concert cards |
| Screenshots | `screenshots/08-home.png`, `screenshots/09-category-concerts.png` |
| Console / network | No errors recorded |

### Responsive layout

The main pages were measured in a headless browser at phone and tablet widths.
For every page, `document.documentElement.scrollWidth` matched the viewport, so
nothing forces a sideways page scroll.

| Width | Pages checked | Result |
| --- | --- | --- |
| 320 px | Home, events, category, details, bookings, admin | No horizontal overflow |
| 390 px | Home, events, category, details, bookings, admin | No horizontal overflow |
| 640 px | Home, events, category, details, bookings | No horizontal overflow |
| 768 px | Home, events, category, details, bookings, admin | No horizontal overflow |

Additional observations:

- A guest sees **Sign in** and **Join** at every width, including 320 px.
- The header keeps its navigation on a second row below 640 px.
- Forms, filters and admin fields stack; event cards move to one or two columns.
- Event rails scroll horizontally with snap points and are swipeable; the
  category carousel also accepts swipe gestures.
- Screenshots: `screenshots/10-mobile-home.png` (390 px) and
  `screenshots/11-tablet-admin.png` (768 px).

### Live deployment

The deployed stack was checked directly against the public URLs.

| Item | URL | Result |
| --- | --- | --- |
| Frontend | https://kata-tan.vercel.app | HTTP 200, events and category carousel rendered |
| API health | https://event-management-6w72.onrender.com/api/health | HTTP 200, `{ "status": "ok" }` |
| Events with Vercel origin | `GET /api/events` | HTTP 200, `Access-Control-Allow-Origin: https://kata-tan.vercel.app` |
| Login preflight | `OPTIONS /api/auth/login` | HTTP 204 with correct CORS headers |
| Admin login | `admin@eventhub.test` | HTTP 200 |
| User login | `aayush@example.com` | HTTP 200 |
| Frontend bundle | `VITE_API_URL` at build time | Contains the Render URL, no `localhost` |
| Browser run | Console and network | No console errors, no failed requests |

The `304 Not Modified` responses on some category requests are normal HTTP
caching, not failures. The Render free plan sleeps after 15 minutes of
inactivity, so the first request after a pause can take 30–60 seconds.

---

## 7. How to reproduce

```bash
# Backend
cd backend
npm install
npm test

# Frontend
cd frontend
npm install
npm test
npm run build
```

The backend test command needs no `.env` values beyond `JWT_SECRET`, which the
test setup supplies. The frontend tests mock the API and need no running server.
