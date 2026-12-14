# Project status

**As of 2026-12-14 · Local only. Nothing has been committed or pushed.**

## Where things stand

ROJGAR Boat has been rebuilt from a job-board prototype into a **worker ↔ customer local-services
marketplace**, keeping its ocean / sail-boat identity. All work is in the local working tree;
the original code is still in git history (`HEAD` = `528c24b`).

| Area | State |
|---|---|
| Security fixes from `PROJECT_AUDIT.md` (C1–C5, H1–H8) | Fixed and covered by API tests |
| Customer flow: browse without account → search → "why suggested" → direct or open request → chat → accept → contact revealed → complete → review | Working, verified in browser |
| Worker flow: 3-step signup (no resume, GPS optional) → invites / nearby jobs → respond → accept → start → finish | Working, verified in browser |
| Language assistant (EN / Hinglish / Hindi) | Working, rule-based, user confirms all fields |
| Trust & safety: reports, disputes, admin queue, suspension, reviews only from completed jobs | Working (API-tested; admin UI viewed) |
| English / हिन्दी interface | Working; some secondary text English-only |
| Mobile layout + bottom tab bar | Verified at 375 px |
| Tests | Backend 51/51, frontend 5/5, production build compiles |
| Docs | Audit, plan, decisions, architecture, risks, test report, deployment, `.env.example` |

## What the owner needs to decide

1. **Push to GitHub.** Nothing has been pushed. Note that a push may auto-deploy through the
   existing Vercel/Render integrations.
2. **Production config before deploying:** `JWT_SECRET` must be ≥ 24 characters (the server
   refuses to start otherwise), `CORS_ORIGINS` must list the frontend origin, and
   `REACT_APP_API_URL` must be set on the frontend host. See `DEPLOYMENT.md`.
3. **Legacy data migration.** Back up, then dry-run `migrate:legacy` on a copy. It has not been
   run in this session.
4. **Paid services (all off for now):** SMS OTP, identity verification, payments.

## Known limitations

- **No SMS:** password-reset codes are generated but not delivered (dev logs only), so in
  production "Forgot password" cannot complete until an SMS provider is approved.
- **No identity verification:** there is no "verified" badge anywhere, deliberately.
- **No blocking** of another user (reporting exists).
- Chat and notifications use polling (10 s / 30 s), not real-time push.
- Photos are stored on local disk unless Cloudinary is configured, and local disk is not
  persistent on Render's free tier.
- Search scores up to 1,000 candidate workers in memory per query, which is fine for
  thousands of workers. A geo-index query is needed beyond that.
- The category list is duplicated in `backend/data/categories.js` and
  `frontend/src/lib/categories.js`, so keep them in sync.
- Create React App is unmaintained (works today; Vite migration recommended later).
- Hindi: rotating search examples, some toasts and the Terms/Safety pages are English only.
- No automated end-to-end tests; no testing on real low-end devices.
- Old `jobs`/`applications` are not visible in the new UI until migrated.

## Local URLs

- App: http://localhost:3000
- API: http://localhost:5000 · health: http://localhost:5000/api/health

Start: `cd backend && npm run dev:local`, then `cd frontend && npm start`.
Demo accounts are listed in `README.md` (fictional data, local database only).
