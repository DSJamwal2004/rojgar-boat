# Database Audit (MongoDB / Mongoose)

## Before
| Collection | Notes | Issues |
|---|---|---|
| `workers` | name, age, gender, skills[], phone (unique), password (hashed), resetOtp, location (string), locationCoords (2dsphere), bio, experienceYears, profilePhotoUrl, rating, ratingCount, notifications[] | rating is not derived from real work; notifications grow without bound; age and gender are unnecessary; coords effectively required; no availability, charges, services or languages |
| `employers` | name, phone (unique), password, resetOtp, email, organisation, location, profilePhotoUrl, notifications[] | mass-assignable; notifications grow without bound |
| `jobs` | title, description, skillsRequired[], salary, employerId, location, jobCoords (**required**, 2dsphere) | no status, category, date or headcount; never closes |
| `applications` | jobId, workerId, status (free string, default "Applied"), appliedAt | no unique index (duplicates were only prevented in code), no enum, no completion |

Missing entities: categories, work requests addressed to a worker, messages, reviews, reports, standalone notifications, admin.

## After (implemented)
| Collection | Purpose | Key indexes / constraints |
|---|---|---|
| `workers` (extended, backward compatible) | + `services[]` (category keys), `area`, `city`, `pincode`, `languages[]`, `availability{status, days[], note}`, `charge{amount, unit}`, `workPhotos[]`, `ratingAvg/ratingCount` (derived), `isActive`, `isSuspended`, `lastActiveAt`. `locationCoords` optional | `phone` unique · `services` · `city` · `pincode` · `locationCoords` 2dsphere (sparse) |
| `employers` (= **customers**; collection name kept so existing accounts still work) | + `city`, `pincode`, `isSuspended`, `isAdmin` | `phone` unique |
| `workrequests` | One job a customer needs done. `mode: direct/open`, category, title, description, skills, place (area/city/pincode/coords), preferredDate, duration, budget, workersNeeded, status, assignedWorkers[] | `{customer, status}`, `{category, status, city}`, `{targetWorker, status}`, `coords` 2dsphere (sparse) |
| `responses` | A worker on a request (invited or interested). Holds status, quote and note | **unique `{request, worker}`** · `{worker, status}` |
| `messages` | Thread per response (customer ↔ that worker) | `{response, createdAt}` |
| `reviews` | One per (request, worker) from the request's customer, only after completion | **unique `{request, worker}`** · `{worker, createdAt}` |
| `reports` | User or request reports with moderation status | `{status, createdAt}` |
| `notifications` | Separate, capped per user (latest 100 kept) | `{userRole, user, createdAt}` |
| `jobs`, `applications` (legacy) | **Left untouched.** `npm run migrate:legacy` copies them into `workrequests`/`responses` without deleting anything | — |

Integrity rules enforced in the service layer (transitions in `services/requestFlow.js`):
- Only the owning customer can change a request. Only the invited or responding worker can act on their response.
- Rating aggregates are recomputed from `reviews` after every write, never set directly.
- Status transitions are checked against an allow-list. Illegal moves return `409`.

Backups: before any migration against a real database, run `npm run backup` (mongodump-free JSON export to `backend/backups/`).
The migration script is idempotent (it skips already migrated ids).
