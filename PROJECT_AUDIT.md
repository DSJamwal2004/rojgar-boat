# ROJGAR-BOAT — Project Audit (Phase One)

Audit date: 2026-12-14 · Baseline commit: `528c24b` (branch `main`, clean tree)

This audit describes the code **as it was before this round of work**. It is a read-only snapshot. The later documents
(`PROJECT_STATUS.md`, `TEST_REPORT.md`) describe the state after the rebuild.

Legend: **[Confirmed]** traced in code or reproduced · **[Suspected]** likely but not proven.

---

## 1. What the product did

| Area | Implementation found |
|---|---|
| Stack | React 19 (Create React App) + Tailwind 3 + lucide-react · Express 5 + Mongoose 9 · MongoDB Atlas · Cloudinary for photos · `natural` (TF-IDF) |
| Roles | `Worker` and `Employer`, separate collections, separate logins, JWT `{id, role}` |
| Core loop | Employer posts a **Job** (GPS required) → Worker browses jobs / "AI" / "GPS" lists → **applies** → Employer accepts / rejects |
| Discovery of workers | `/workers` page (employer-only) lists **every** worker from a public endpoint. No search, filter, or request to a worker |
| Communication | None. No messaging and no contact hand-off |
| Completion / reviews | None tied to work. A free-floating `/rate-worker/:id` lets any logged-in user add ratings without limit |
| Notifications | Embedded arrays on Worker/Employer; navbar polls **every 500 ms** |
| Password reset | OTP printed to the server console (no SMS) |
| Visual identity | "Ocean" theme: sky-blue gradient, animated waves, drifting sail-boat (brown hull, coral `#FF6B6B` sail, yellow flag), rotating sun (`#FDB813`), clouds, white glass cards, blue = worker, green = employer, dark `gray-900` navbar with lucide `Sailboat` logo, boat loader |

**Verdict:** the code implements a *recruitment-style job board* (post → apply → accept). It does not implement the
marketplace in the brief. A customer cannot find a worker and ask them to do a job, the two sides cannot talk, nothing
tracks the job to completion, and there are no genuine reviews.

## 2. Execution flows traced

1. **Worker sign-up**: `WorkerRegister.js` → `POST /api/workers/create`. The form **requires browser GPS**, and the server rejects
   the request without coordinates. Age and gender are collected. Skills are free text.
2. **Login**: `POST /api/auth/{worker|employer}/login` → token in `localStorage` (`workerToken`/`employerToken`).
3. **Job post**: `JobPost.js` → `POST /api/jobs/create` (GPS required, salary number).
4. **Worker discovery of jobs**: `/api/jobs` (all jobs, no paging), `/recommend/ai` (TF-IDF over all jobs), `/recommend/gps` (`$geoNear`, no limit).
5. **Apply / decide**: `/api/applications/apply`, `/:id/accept`, `/:id/reject` (ownership checked ✔).
6. **API base URL**: most pages use `process.env.REACT_APP_API_URL || "https://rojgar-boat-backend.onrender.com"`.

## 3. Findings

### Critical
| # | Finding | Status |
|---|---|---|
| C1 | `GET /api/workers` is **public** and returns every worker document: phone number, exact GPS coordinates, notifications, age, gender | Confirmed |
| C2 | `GET /api/employers` is **public** and returns every employer's phone, email, organisation and notifications | Confirmed |
| C3 | `PUT /api/employers/me` passes `req.body` straight to `findByIdAndUpdate`. This mass-assignment lets a caller overwrite `password` with an unhashed value, `resetOtp`, `notifications` and other fields | Confirmed |
| C4 | `POST /api/workers/rate/:workerId`: any authenticated user (a worker included) can post unlimited ratings for anyone, including themselves. Ratings are not tied to work, so they can be faked | Confirmed |
| C5 | Local development silently targets **production**. The frontend falls back to the Render URL, and `backend/.env` points at Atlas, so testing writes real data | Confirmed |

### High
| # | Finding | Status |
|---|---|---|
| H1 | `GET /api/workers/find/:phone` lets any logged-in user look up a worker by phone and get the full document | Confirmed |
| H2 | Application lists `populate()` full Worker/Employer documents (notifications, exact coordinates) into the other party's view | Confirmed |
| H3 | No rate limiting anywhere. The 6-digit OTP can be brute-forced within its 5-minute window, and login responses reveal whether an account exists (`404 Worker not found`) | Confirmed |
| H4 | `JWT_SECRET` falls back to `"dev_secret"`. If the variable is missing in production, anyone can forge tokens | Confirmed (code); prod config not verified |
| H5 | GPS is mandatory for worker registration and job posting. This blocks users who deny permission or have weak GPS, which works against the target audience | Confirmed |
| H6 | Uploads: no size or type limit, temp files are left behind when an upload errors, and everything depends on paid Cloudinary credentials | Confirmed |
| H7 | `createEmployer` spreads `req.body` into the model (mass assignment) | Confirmed |
| H8 | Navbar polls notifications every 500 ms (≈120 requests/min per tab) | Confirmed |

### Medium
| # | Finding | Status |
|---|---|---|
| M1 | Product mismatch: no customer→worker request, no messaging, no completion, no reviews, no categories | Confirmed |
| M2 | Jobs have no status, so they never close. Application statuses stop at Applied/Accepted/Rejected | Confirmed |
| M3 | "AI" matching builds a 2-document TF-IDF for each pair, which makes IDF degenerate. Location is compared by exact string, and it **crashes if `worker.location` is undefined** | Confirmed |
| M4 | The bell click calls `/notifications/clear`, which deletes **all** notifications whenever any one is older than 7 days | Confirmed |
| M5 | Notification arrays grow without bound inside user documents | Confirmed |
| M6 | No pagination on any list endpoint | Confirmed |
| M7 | Duplicate `markWorkerNotificationsRead` export and dead `backend/index.js` | Confirmed |
| M8 | Unneeded personal data (age, gender) collected at sign-up | Confirmed |

### Low
| # | Finding | Status |
|---|---|---|
| L1 | `<title>React App</title>`, CRA boilerplate `App.css`, default `App.test.js` ("learn react") which fails | Confirmed |
| L2 | DB host name logged on start-up | Confirmed |
| L3 | README overstates the AI capabilities | Confirmed |
| L4 | No `.env.example`, no backend start script, no tests | Confirmed |

## 4. Positive findings (kept)
- bcrypt password hashing, `select:false` on password and OTP, OTPs stored hashed.
- Ownership checks on accept/reject and job delete.
- A distinctive and memorable visual identity (ocean / boat / sun), which became the foundation of the redesign.
- A disclaimer that correctly frames the platform as an intermediary (not an employer, no payments).
