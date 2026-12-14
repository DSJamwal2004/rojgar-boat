# Deployment

> Production: https://rojgar-boat.vercel.app (Vercel) with the API on Render and data on
> MongoDB Atlas. Merging to `main` redeploys both automatically — merge only when you intend to release.

## 1. Local development (no cloud services, no cost)

```bash
cd backend  && npm install && npm run dev:local   # API on http://localhost:5000
cd frontend && npm install && npm start           # App on http://localhost:3000
```

`dev:local` starts a private MongoDB on `127.0.0.1:27018` with data in `backend/.localdb/`
(git-ignored), seeds fictional demo data the first time, and ignores Cloudinary keys
unless `USE_CLOUDINARY=1`. It never touches the database in `backend/.env`.

Reset demo data: `cd backend && MONGO_URL=mongodb://127.0.0.1:27018/rojgarboat_local npm run seed -- --reset`
(while `dev:local` is running). The seed script refuses any database that is not on localhost.

## 2. Backend (e.g. Render)

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `npm start` (runs `node server.js`) |
| Node | 20 or newer |

Environment variables (see `backend/.env.example`):

- `NODE_ENV=production`
- `MONGO_URL` — your Atlas connection string
- `JWT_SECRET` — **at least 24 characters**. The server refuses to start in production
  with a shorter secret. If your current Render secret is shorter, replace it; all users
  will then need to log in again (that is expected).
- `CORS_ORIGINS` — the exact frontend origin(s), comma-separated, e.g. `https://rojgar-boat.vercel.app`
- Optional: `CLOUDINARY_*` for photo hosting. Without it, photos go to `backend/uploads`,
  which is **not persistent** on Render's free tier — configure Cloudinary for production.

Health check path: `/api/health` (expects `{"ok":true,"db":"connected"}`).
Render's free plan sleeps when idle; the first request after a pause can take up to a minute.

## 3. Frontend (e.g. Vercel)

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build` (`CI=false react-scripts build`, Linux shell syntax) |
| Output directory | `build` |

Environment variable: `REACT_APP_API_URL=https://<your-backend-host>` (no trailing slash).
There is deliberately no hard-coded production fallback. A build without this variable
will call `/api` on its own origin.

Client-side routing: add a rewrite of all paths to `/index.html` (Vercel does this for CRA
by default; on other hosts add a SPA fallback).

On Windows, build locally with `npx react-scripts build` (the `CI=false` prefix is Linux syntax).

## 4. Existing production data

The new models extend the old `workers` and `employers` collections without removing any
field, and passwords use the same bcrypt hashes, so existing accounts should still log in
(verified with legacy-shaped test data only, not with a copy of production). Old `jobs`/`applications` are not shown in
the new request flow until migrated.

Before migrating, **back up**:

```bash
cd backend
MONGO_URL="<production url>" npm run backup          # EJSON export to backend/backups/
MONGO_URL="<production url>" npm run migrate:legacy  # dry run: prints what would change
MONGO_URL="<production url>" npm run migrate:legacy -- --apply
```

The migration is designed to be additive and idempotent: old jobs are copied to work requests
and applications to responses, worker city/services are filled from old fields, and nothing is
deleted. **It has not been run in this session** (there is no legacy data locally). Try it first
on a restored copy of the backup, never straight on production. Running it is the owner's decision.

### Atlas free tier pauses

Free (M0) clusters are paused after a long period without connections. While paused, the
connection string stops resolving (`querySrv ENOTFOUND …`) and the live site cannot reach its
data. Fix: Atlas → Database → **Resume**. This happened once, before the 2026-12-14 release.

## 5. Release checklist

- [ ] `cd backend && npm test` passes
- [ ] `cd frontend && CI=true npm test -- --watchAll=false` passes and `npm run build` compiles
- [ ] Production env vars set (section 2 and 3), `JWT_SECRET` ≥ 24 chars, `CORS_ORIGINS` exact
- [ ] Database backup taken
- [ ] Cloudinary configured (or accept non-persistent uploads)
- [ ] After deploy: `/api/health` returns ok; log in as a real account; post and cancel a test request

## 6. Release history

- **2026-12-14:** first release of the rebuild (PR #1). Settings updated as in section 2–3, backup
  taken (`backend/backups/`, kept off GitHub), merged, both hosts redeployed, live checks passed.
