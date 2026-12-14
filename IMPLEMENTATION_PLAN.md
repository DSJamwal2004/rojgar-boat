# Implementation Plan

Sequence: ANALYSE → PLAN → IMPLEMENT LOCALLY → TEST → LOCALHOST → OWNER VERIFICATION → (approval) → PUSH.

## Decisions
1. **Keep the stack** (Express 5 + Mongoose, React 19 + Tailwind 3 on CRA). It works, and the team knows it. A rewrite to another framework adds risk without helping users.
2. **Keep collection names** (`workers`, `employers`) so existing accounts keep working. In the product and UI, "employer" becomes **customer** ("someone who needs work done"). The API offers `/api/customers` (and keeps `/api/employers` as an alias of the same router).
3. **One request model** (`WorkRequest`) covers both *direct* requests (customer → chosen worker) and *open* requests (posted for nearby workers to respond to).
4. **Matching is deterministic and explainable.** The natural-language helper is a rule-based parser with no paid LLM. Both run locally and cost nothing.
5. **Location** is PIN code / city / area, with optional browser GPS. Distances use a built-in table of city centroids when no GPS is given. No paid geocoder.
6. **Payments stay off-platform** (as the existing disclaimer says). No gateway.
7. **No paid SMS.** OTP for password reset is logged to the server console in development only.

## Work breakdown

Status as of 2026-12-14 (released). ✅ done and verified (tests and/or browser) · ⚠️ done with limits noted · ⏳ not done.

| # | Work | Status | Evidence / notes |
|---|---|---|---|
| 1 | Backend restructure: `app.js` + `server.js`, config validation, helmet, rate limits, error handler, serializers | ✅ | API + rate-limit tests |
| 2 | Models: Worker/Employer extensions, WorkRequest, Response, Message, Review, Report, Notification | ✅ | API tests, seed |
| 3 | Unified auth `/api/auth/register` + `/login` (legacy routes kept), OTP reset with attempt limit | ⚠️ | Tested; **no SMS delivery** (no paid provider approved) |
| 4 | Categories + NL parser + matching/scoring service | ✅ | 21 unit tests; parser improved after walkthrough |
| 5 | Worker discovery, public profile, my profile, availability | ✅ | API tests + browser |
| 6 | Work requests: create (direct/open), list, detail, respond, accept/decline, start, complete, cancel, dispute | ✅ | API lifecycle tests + full browser walkthrough |
| 7 | Messaging, notifications (30 s polling), reviews, reports, admin | ✅ | API tests (incl. resolve + suspend) + browser |
| 8 | Local DB runner, fictional seed (localhost only), legacy migration, backup | ⚠️ | Runner and seed used all session; **migration and backup not run** (no legacy data locally) |
| 9 | Frontend rebuild on the ocean identity, onboarding, dashboards, request detail, chat, EN/हिन्दी | ✅ | Browser walkthrough desktop + mobile; some secondary text English-only |
| 10 | Tests: backend Jest + Supertest, frontend RTL, manual browser walkthrough | ⚠️ | 51 + 5 passing; no automated E2E suite |
| 11 | Docs: README, architecture, decisions, test report, deployment, `.env.example`, status | ✅ | This set of files |
| 12 | GitHub push, merge and production release | ✅ | PR #1 merged and deployed 2026-12-14 with owner approval; live checks passed |

## Deferred (needs a decision or budget)
- SMS OTP for sign-up/reset (paid provider) · identity verification (paid) · payments/escrow
- Blocking another user · real-time chat (SSE/WebSockets) · offline/PWA install
- Move from CRA to Vite · share one category list between frontend and backend
- Geo index-based search for scale (current scoring loads up to 1,000 candidates per query)
