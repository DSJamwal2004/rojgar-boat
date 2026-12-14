# Architecture overview

ROJGAR Boat is a two-sided local-services marketplace: **workers** (plumbers, electricians,
cleaners, drivers, helpers…) and **customers** (households, shops, small businesses) who need
work done. It is a meeting place. It does not employ anyone, handle payments or verify identity.

```
 Browser (React 19, CRA, Tailwind)              Express 5 API                    MongoDB
 ─────────────────────────────────              ─────────────                    ───────
 pages/ ── lib/api.js ──fetch /api/*──▶ app.js: helmet · CORS · JSON 100 kB ──▶ workers
 components/        (JWT in localStorage)        sanitizeBody · rate limits      employers (= customers)
 lib/i18n (EN/हिन्दी)                             routes/* ─▶ services/*         workrequests
                                                 errorHandler                    responses · messages
                                                 /uploads (local) or Cloudinary  reviews · reports
                                                                                 notifications
```

## Backend (`backend/`)

| Layer | Files | Responsibility |
|---|---|---|
| Entry | `server.js`, `app.js`, `config/env.js`, `config/db.js` | Load config, refuse unsafe production config, build the Express app (testable without a port) |
| Middleware | `middlewares/auth.js`, `middlewares/security.js` | JWT auth (`requireAuth`, `optionalAuth`, `requireRole`, `requireAdmin`), suspension check, rate limits, `$`/`.` key stripping, 404 + error handler |
| Routes | `routes/auth.js` `workers.js` `customers.js` `requests.js` `responses.js` `misc.js` `admin.js` | HTTP surface. Thin: validate → load → authorise → call service → serialise |
| Services | `validate.js` | Input validation that throws `HttpError` (400/404) |
| | `serialize.js` | **The only way data leaves the API.** Public shapes have no phone, coordinates, password or notifications |
| | `matching.js` | Hard filters + 0–100 score with reason codes (see below) |
| | `nlParser.js` | Rule-based EN/Hinglish/Hindi request understanding |
| | `requestFlow.js` | Request/response loading, ownership checks, atomic "agree", rating recompute |
| | `location.js` | Haversine, city centroids, PIN proximity, public distance rounding |
| | `notify.js`, `uploads.js` | Notifications (capped 100/user); image checks (3 MB, jpeg/png/webp, magic bytes) |
| Data | `data/categories.js`, `data/cities.js` | 16 service categories with skills and keywords (EN + HI); ~57 Indian cities with aliases |
| Scripts | `dev-local.js`, `seed.js`, `backup.js`, `migrate-legacy.js` | Local DB runner, fictional seed (localhost only), EJSON backup, additive legacy migration |

### Request lifecycle

```
WorkRequest:  open ──▶ assigned ──▶ in_progress ──▶ completed
                 │          │              │
                 └──────────┴──────────────┴──▶ cancelled / disputed

Response (one per worker per request):
  invited ──(worker accepts)──▶ accepted
  interested ──(customer chooses)──▶ accepted
  invited/interested ──▶ declined · withdrawn · not_selected (when slots fill)
```

- **Direct** requests go to chosen workers (`invited`). **Open** requests are visible to matching
  workers, who mark themselves `interested`.
- `agree()` fills a slot with an atomic `findOneAndUpdate` guarded on `workersNeeded`, so two
  simultaneous accepts cannot overbook a job.
- Phone numbers are exchanged **only** between a customer and a worker whose response is
  `accepted`, and only while the request is not cancelled.
- Reviews: one per (request, worker), only from the request's customer, only after `completed`.
  The worker's rating is recomputed from visible reviews by aggregation (never typed in).
- Disputes create a `Report` flagged `isDispute`; admins resolve them from `/admin`.

### Matching

Hard filters: category offered, not suspended, active, within radius (if given), availability
(if "available now"). Score out of 100:

| Part | Max | Notes |
|---|---|---|
| Location | 30 | Exact distance when both sides have coordinates; otherwise same PIN 28 / area 26 / nearby PIN 20 / city 18 / approx. distance by city centroid |
| Availability | 20 | Status + working days vs. requested date |
| Skills | 15 | Overlap with requested skills and words in the description |
| Budget | 15 | Charge vs. budget; **neutral 7** when either is unknown |
| Experience | 10 | Capped at 10 years so veterans don't drown newcomers |
| Reviews | 10 | Bayesian average (prior 4.0, weight 3) so one 5★ review doesn't beat twenty 4.8★ |
| Newcomer boost | +3 | Workers < 45 days old with no reviews — not penalised for being new |

Every result carries reason codes, which the UI shows under "Why suggested".
Protected attributes (gender, age, religion, caste) are never stored for matching or used.

## Frontend (`frontend/src/`)

- `App.js` — lazy-loaded routes, `Protected` wrapper (role-aware), redirects from old URLs.
- `lib/` — `api.js` (fetch wrapper, token store, no production fallback URL), `auth.js`
  (AuthProvider), `i18n.js` (English/Hindi), `categories.js` (mirror of backend list + icons),
  `format.js` (money, dates, reason text).
- `components/` — `Brand.js` (sail-boat, sun, waves, clouds), `ui.js` (shared primitives,
  modal via portal), `Navbar.js` (desktop bar + mobile bottom tabs, notification bell polling
  every 30 s while visible), `WorkerCard`, `RequestCard`, `Chat` (polls every 10 s),
  `QuickRequest`, `LocationFields` (GPS optional), `VoiceButton` (Web Speech API), `ReportButton`.
- `pages/` — Home, FindWorkers, WorkerPublic, PostRequest (assistant + form), Join/JoinWorker/
  JoinCustomer, Login, ForgotPassword, Dashboard (worker/customer), FindWork, RequestDetail,
  Profile, Admin, Terms, Safety, NotFound.

Visual identity kept from v1: ocean/sky gradients, sail-boat mark, sun and waves; **blue = worker,
green = customer**. Motion respects `prefers-reduced-motion`.

## Security model (summary)

- JWT `{ id, role, admin }`, 7-day expiry; every protected request reloads the user and rejects
  suspended accounts.
- Authorisation is checked per object (owner / invited-or-responding worker / admin). A request
  or response the user has no part in returns **404** (its existence is not confirmed); an action
  the user may see but not perform returns 403.
- Rate limits: auth 30/15 min, OTP 6/hour, writes 60/min, API 300/min (per IP).
- OTP reset: hashed code, 10-minute expiry, locked after 5 wrong attempts; generic responses
  to avoid account enumeration. **No SMS is sent** (no paid provider); in development the code
  is printed to the server log.
- Uploads: size/type limits and magic-byte checks; stored on Cloudinary when configured.
