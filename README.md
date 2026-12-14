# ⛵ ROJGAR Boat

**Find local workers. Find work near you.**

ROJGAR Boat connects people who need work done (households, shops, small businesses) with
local workers: plumbers, electricians, carpenters, painters, masons, cleaners, cooks, drivers,
movers, helpers and more. No resumes, no job interviews. Describe the work, find someone nearby,
agree the details, get it done.

ROJGAR Boat is a meeting place. It does not employ workers, handle payments or verify identity.

**Live:** https://rojgar-boat.vercel.app

## What it does

**For customers**
- Browse and search workers **without an account**, by service, area / city / PIN, distance,
  availability and budget
- See **why** each worker is suggested (distance, availability, skills, price, reviews)
- Send a **direct request** to a worker, or **post a job** for nearby workers to respond to
- Describe the job in your own words (English, Hindi or Hinglish, typed or spoken). The
  assistant fills the form, and you check every field before posting
- Chat, confirm a worker (phone numbers are shared only then), mark complete, leave a review

**For workers**
- Free profile in 3 quick steps: no resume, no GPS required
- Set availability (available / busy / not taking work), charges, skills, work photos
- Get invited, or respond to jobs posted near you, then accept, start and finish
- Reviews come only from customers who completed a job with you. New workers get a fair
  chance in rankings

**Trust & safety**
- Phone numbers and exact locations are never public
- Report a user or a job; raise a dispute on a job; admins review a queue and can suspend accounts
- No fake ratings or badges: ratings are calculated from real completed-job reviews only

## Tech

React 19 (Create React App) · Tailwind CSS · Express 5 · MongoDB / Mongoose 9 · JWT ·
Jest + Supertest + mongodb-memory-server. See [ARCHITECTURE_OVERVIEW.md](ARCHITECTURE_OVERVIEW.md).

## Run it locally

Needs Node.js 20+. Nothing else: no MongoDB install, no cloud accounts.

```bash
# Terminal 1 — API on http://localhost:5000
cd backend
npm install
npm run dev:local

# Terminal 2 — app on http://localhost:3000
cd frontend
npm install
npm start
```

`npm run dev:local` starts a private MongoDB on this machine (data in `backend/.localdb/`) and
fills it with **fictional** demo data the first time. It does not use `backend/.env`'s database,
and it does not upload to Cloudinary. The first run downloads a MongoDB server binary (several hundred MB, cached in `backend/node_modules/.cache`).

### Demo accounts (local only, fictional)

Password for every demo account: `demo1234`

| Role | Mobile | Who |
|---|---|---|
| Customer | 9000000001 | Asha Verma, Pune: has open and completed requests |
| Customer | 9000000002 | Green Leaf Cafe, Delhi |
| Customer | 9000000003 | Rakesh Builders, Jaipur |
| Admin (customer login) | 9000000009 | Opens `/admin` |
| Worker | 9100000001 | Ramesh Kumar, plumber, Pune: has a pending invite |
| Workers | 9100000002 – 9100000025 | 24 more workers across services and cities |

## Tests

```bash
cd backend  && npm test                                   # 51 tests
cd frontend && CI=true npx react-scripts test --watchAll=false   # 5 tests
```

Results and the manual walkthrough are in [TEST_REPORT.md](TEST_REPORT.md).

## Deploy

Production runs on **Vercel** (frontend) + **Render** (backend) + **MongoDB Atlas**, and
redeploys automatically when `main` changes. See [DEPLOYMENT.md](DEPLOYMENT.md). In short:
backend on Render (`npm start`, set `MONGO_URL`, `JWT_SECRET` ≥ 24 chars, `CORS_ORIGINS`);
frontend on Vercel (set `REACT_APP_API_URL`).
Templates: [backend/.env.example](backend/.env.example), [frontend/.env.example](frontend/.env.example).

## Project documents

| Document | What it covers |
|---|---|
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Where things stand, decisions needed, known limitations |
| [PROJECT_AUDIT.md](PROJECT_AUDIT.md) | Audit of the original code (Critical → Low findings) |
| [PRODUCT_GAP_ANALYSIS.md](PRODUCT_GAP_ANALYSIS.md) | Product gaps vs. a local-services marketplace |
| [UI_UX_AUDIT.md](UI_UX_AUDIT.md) | UI/UX and accessibility review |
| [DATABASE_AUDIT.md](DATABASE_AUDIT.md) | Data model review |
| [RISK_REGISTER.md](RISK_REGISTER.md) | Risks and mitigations |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Plan and per-item status |
| [ARCHITECTURE_OVERVIEW.md](ARCHITECTURE_OVERVIEW.md) | How the system fits together |
| [ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md) | Why it is built this way |
| [TEST_REPORT.md](TEST_REPORT.md) | Automated and manual test results |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Local, Render, Vercel, data migration |

## License

MIT. See [LICENSE](LICENSE).
