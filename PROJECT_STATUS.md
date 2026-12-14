# Project status

**As of 2026-12-14 · Live at https://rojgar-boat.vercel.app**

## Where things stand

ROJGAR Boat has been rebuilt from a job-board prototype into a **worker ↔ customer local-services
marketplace**, keeping its ocean / sail-boat identity. The rebuild was merged into `main`
through PR #1 and deployed on 2026-12-14. The original code is still in git history (`528c24b`).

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

## Release log

| Date | What happened |
|---|---|
| 2026-12-14 | Production settings updated: new `JWT_SECRET` (all users logged out once), `CORS_ORIGINS`, `NODE_ENV`, `REACT_APP_API_URL` |
| 2026-12-14 | Atlas cluster found **paused** (free-tier inactivity) and resumed; live data backed up (1 customer, 3 workers, 1 job, 1 application) |
| 2026-12-14 | PR #1 merged; Render and Vercel redeployed; owner checked health, search, login, post + cancel a job, mobile |

## Open decisions

1. **Legacy data migration.** The single old job and application are not shown in the new UI.
   Migrate with `migrate:legacy` (dry run first) or let users re-post.
2. **Paid services (all off for now):** SMS OTP, identity verification, payments.
3. **Atlas free tier pauses after long inactivity**, which takes the site's database offline.
   Keep the site in use, check the Atlas dashboard occasionally, or move to a paid tier.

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

## URLs

- Live app: https://rojgar-boat.vercel.app
- Local app: http://localhost:3000
- Local API: http://localhost:5000 · health: http://localhost:5000/api/health

Start: `cd backend && npm run dev:local`, then `cd frontend && npm start`.
Demo accounts are listed in `README.md` (fictional data, local database only).
