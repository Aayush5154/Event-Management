# Test Report

**Project:** EventHub — Event Ticket Booking System
**Date:** 11 December 2026
**Environment:** Windows, Node.js v22.16.0, npm
**Reporter:** Project author

All figures below are copied from command output produced on the date above.
Tests are not skipped, and no coverage number is claimed because the project does
not use a coverage reporter.

---

## 1. Summary

| Suite | Command | Result |
| --- | --- | --- |
| Backend | `npm test` (in `backend/`) | **5 suites, 83 tests passed, 0 failed** |
| Frontend | `npm test` (in `frontend/`) | **4 files, 39 tests passed, 0 failed** |
| Production build | `npm run build` (in `frontend/`) | **Success**, 125 modules transformed |
| Live UI check | Event details page for `DIW-4353` | **Passed**, no console or network errors |

Backend suite time: **38.7 s**. Frontend suite time: **41.5 s**.

The backend tests run against a one-node in-memory MongoDB replica set created
by `mongodb-memory-server`. A replica set is required because bookings and
cancellations use transactions. No test reads or writes the Atlas database.

---

## 2. Backend results

Command:

```bash
cd backend
npm test
```

Output:

```
Test Suites: 5 passed, 5 total
Tests:       83 passed, 83 total
Snapshots:   0 total
Time:        38.656 s, estimated 84 s
Ran all test suites.
```

Suites:

| File | Area |
| --- | --- |
| `tests/auth.test.js` | Registration, login, validation, duplicate email, password handling |
| `tests/authorization.test.js` | Missing/invalid tokens, admin-only routes, deleted users |
| `tests/events.test.js` | Create/list/search/update/delete events, pagination, filters, unique codes, seat additions, protected deletion |
| `tests/bookings.test.js` | Booking, ticket limits, past events, price snapshot, ownership, cancellation, double cancellation, concurrency |
| `tests/health.test.js` | Health endpoint, JSON 404 shape, malformed JSON body |

Regression tests added in the final pass:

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
✓ src/test/admin.test.jsx (8 tests)
✓ src/test/auth.test.jsx (10 tests)
✓ src/test/bookings.test.jsx (7 tests)
Test Files  4 passed (4)
     Tests  39 passed (39)
```

Coverage by page:

| Area | What is checked |
| --- | --- |
| Events | API list, loading, empty, error, search filters, pagination parameters, **enabled Book button**, **disabled Book button when sold out**, **disabled Book button when started** |
| Event details | Quantity input, estimated total, invalid quantity blocking, successful booking and refresh, backend error, guest sign-in prompt, started event |
| My bookings | Booking details, status, cancel flow, cancellation errors |
| Admin | Create validation, create, backend error, edit, delete confirmation, add seats, invalid seat quantity |
| Authentication | Login validation, session storage, wrong credentials, registration validation, password rules, no role escalation |

The three card-level Book button tests were added to close the assignment
requirement that the button must be disabled for sold-out or started events.

---

## 4. Production build

Command:

```bash
cd frontend
npm run build
```

Output:

```
✓ 125 modules transformed.
dist/index.html                   1.01 kB │ gzip:   0.54 kB
dist/assets/index-f4nuTNtL.css   33.57 kB │ gzip:   6.70 kB
dist/assets/index-DX5aClac.js   372.23 kB │ gzip: 117.59 kB
✓ built in 23.77s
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
| Git history with descriptive messages | Done locally | 15 commits are not yet pushed |
| AI co-author trailers | Done for AI-assisted commits | Verified with `git log`; early manual commits have none |
| README with setup and "My AI Usage" | Done | `README.md` |
| Screenshots | Done | `screenshots/01..06` plus the live event-page capture `07-event-details-live.png` |
| Test report | Done | This file |
| Original AI session exports in `prompts/` | **Pending user action** | The folder is empty. Exports must be the real, unedited sessions; they cannot be generated by the project code. |
| Optional live deployment | Not done | Optional brownie-point item |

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
