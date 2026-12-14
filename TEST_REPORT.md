# Test report

Date: 2026-12-14 · Machine: Windows 11, Node 24.11.1 · All runs against local, in-memory or
local-disk MongoDB. No test touched Atlas, Cloudinary or any paid service.

## Summary

| Suite | Command | Result |
|---|---|---|
| Backend unit + API | `cd backend && npm test` | **51 / 51 passed** (4 suites) |
| Frontend | `cd frontend && CI=true npx react-scripts test --watchAll=false` | **5 / 5 passed** |
| Frontend production build | `cd frontend && npx react-scripts build` | **Compiled successfully**, main JS 100.3 kB gzip, CSS 9.2 kB |
| Manual browser walkthrough | localhost:3000 + localhost:5000 (dev:local) | All flows below completed; 7 defects found and fixed |

## Backend tests (Jest + Supertest + mongodb-memory-server)

**API (`tests/api.test.js`, 29 tests)**
- Auth: minimal worker signup (no GPS); phone normalisation and duplicates; validation errors;
  login with identical errors for wrong password vs unknown phone; legacy employer login;
  tampered tokens; OTP attempt counting with generic responses; OTP success; suspended accounts.
- Privacy: search and public profile never expose phone or coordinates; the old public listing
  endpoints are gone; mass assignment ignored; NoSQL operator injection in login neutralised.
- Search: filter by service with nearest first and reasons; free text → category; pagination;
  assistant parse endpoint.
- Lifecycle: invite → accept → contact revealed → start → done → complete → review; decline;
  open request with several responders where extras close when slots fill; cancel hides
  contacts; dispute creates a report.
- Authorisation: customers can't see or change each other's requests; workers can't act on
  others' responses; admin routes restricted; admin resolves a report and suspends a worker (who then loses API access and disappears from search); can't report yourself; invalid ids → 404, not 500.
- Uploads: non-images rejected even with an image extension; real PNG stored locally.

**Rate limiting (`tests/ratelimit.test.js`, 1 test)**: login is blocked after repeated attempts.

**Language assistant (`tests/nlParser.test.js`, 11 tests)**: English, Hinglish and Hindi;
budget vs PIN disambiguation; counts ("2 people", "3 painters", "2 electrician"); area before
city; "2 BHK" not read as a worker count; ambiguous input reported honestly; never invents values.

**Matching (`tests/matching.test.js`, 10 tests)**: service filter; distance ordering; radius;
new workers not ranked below average ones; newcomer boost limited; experience cap; availability
filter; budget fit; protected attributes have no effect; open-request matching for workers.

## Frontend tests (React Testing Library, `src/App.test.js`, 5 tests)
Home page explains both sides of the marketplace; language toggle switches to Hindi; all 16
service categories are shown; protected pages send logged-out visitors to login; match reasons
are human-readable.

## Manual walkthrough (built-in browser, desktop 1024 px and mobile 375 px)

Seeded fictional accounts were used; password for all is in `backend/scripts/seed.js`.

| # | Flow | Result |
|---|---|---|
| 1 | Home page loads, stats from real counts (25 workers, completed jobs, 16 services) | ✅ (after fix D1, D2) |
| 2 | Customer login (Asha, 9000000001) → dashboard with active/completed/cancelled tabs | ✅ (greeting fix D3) |
| 3 | Search "leaking tap" → category guess "Plumber", 3 workers, "Why suggested" reasons | ✅ (display fixes D4) |
| 4 | Send a direct request to a worker from the search card → request detail page | ✅ (suggestion radius fix D5) |
| 5 | Post a job via the assistant: Hinglish text → electrician, tomorrow morning, 2 workers, ₹800/day, Hadapsar, Pune 411028 → confirm → posted | ✅ (parser fixes D6) |
| 6 | Worker login (Ramesh, 9100000001) → pending invite → chat quick reply → accept → customer's phone revealed → "I've started" → "I've finished" | ✅ |
| 7 | Customer confirms completion → 4★ review → worker rating recomputed (5.0 → 4.5 from 2 reviews) | ✅ |
| 8 | Mobile viewport: bottom tab bar, cards, filters collapse | ✅ |
| 9 | Hindi toggle: navigation, hero, categories, tab bar in Hindi; persists across pages | ✅ (search placeholder examples remain English) |
| 10 | Admin (9000000009) → `/admin` overview and report queue | ✅ |
| 11 | Logout from a protected page returns to home | ✅ (after fix D7) |
| 12 | New worker signup in 3 steps (name/phone/password → service + skill + experience → city + languages + terms) → dashboard with profile-completion tips | ✅ |
| 13 | Browser console after fixes: no errors | ✅ |

### Defects found during the walkthrough (all fixed)

| ID | Severity | Defect | Fix |
|---|---|---|---|
| D1 | High | Home page crashed (`destroy is not a function`): an effect returned the value of `window.scrollTo`, which is a Promise in some embedded browsers | Effect body made a block (`App.js`) |
| D2 | High | Backend failed to restart: the seed ran twice because `estimatedDocumentCount` read stale metadata after an unclean stop → duplicate key crash | Exact `countDocuments` in `seed.js` |
| D3 | Low | Customer greeting had no name | `Dashboard.js` |
| D4 | Low | "1 reviews"; distance "1169.5 km"; distance overflowing narrow cards | `ui.js` plural, rounding ≥ 20 km, wrapping place line |
| D5 | Medium | "Invite workers who fit" suggested a worker 1,170 km away | Suggestions limited to 50 km (`RequestDetail.js`) |
| D6 | Medium | Assistant missed "2 electrician" (count) and "Hadapsar Pune" (area); plurals like "painters" not recognised; titles were truncated raw text | `nlParser.js` role-word counts, area-before-city, plural matching, title from category + skills; tests added |
| D7 | Medium | Logging out on a protected page bounced to `/login?next=…` | Auth state records a deliberate logout; `Protected` goes home |

Also hardened while testing: the seed script now refuses any non-localhost database
(previously it only refused Atlas URLs and had an override flag).

## Production smoke test (2026-12-14, after release)

Done by the owner on https://rojgar-boat.vercel.app after PR #1 was merged and deployed:

| Check | Result |
|---|---|
| `GET /api/health` on Render | ✅ `ok`, database connected |
| New home page loads with real counts | ✅ |
| Search reaches the API (no CORS / URL errors) | ✅ |
| Log in with a real account | ✅ |
| Post a job, then cancel it | ✅ |
| Site on a phone, Hindi toggle | ✅ |

## Not covered / limits of this testing
- No automated end-to-end (Playwright/Cypress) suite; the browser walkthrough was manual.
- Not tested on real low-end Android devices or slow 3G; only viewport emulation.
- Voice input (Web Speech API) not exercised: it depends on browser support and microphone permission.
- Photo upload tested via API tests, not through the browser UI.
- OTP password reset tested via API only; no SMS delivery exists.
- Legacy migration (`migrate:legacy`) and backup scripts have **not been run** in this session (no legacy data locally). Run them first against a copy of production.
- Screen-reader testing was limited to the accessibility tree; no NVDA/TalkBack session.
