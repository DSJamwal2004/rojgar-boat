# Architecture decisions

Short records of the choices made in this rebuild, why, and what would change them.

### ADR-1 · Keep the stack (React CRA + Express + MongoDB/Mongoose)
**Why:** The existing deployment (Vercel + Render + Atlas) and data already use it, and the
owner can run it. A framework migration would add risk without user benefit.
**Trade-off:** Create React App is unmaintained. **Revisit:** move to Vite when convenient;
the source has no CRA-specific code apart from `react-scripts` and the dev proxy.

### ADR-2 · Rebuild the code, keep the data model compatible
**Why:** The audit found critical leaks (public endpoints returning phones, coordinates and
notifications; mass assignment; fake ratings) spread across every controller. Patching each
would have left the same patterns behind. The `workers` and `employers` collections are kept
and only extended, so existing accounts still log in. "Employer" is shown as "customer"
everywhere; the collection name and legacy routes (`/api/employers`, `/worker/login`) remain.

### ADR-3 · One serializer layer for all output
**Why:** Most leaks came from returning raw Mongoose documents. `services/serialize.js` is the
only path out of the API. Public shapes never include phone, coordinates, password hashes or
notification lists. Contact details are added only for accepted, non-cancelled pairs.

### ADR-4 · Structured work requests instead of "jobs + applications"
**Why:** Local services are short, informal engagements, not recruitment. A request has a
category, place, time, budget and number of workers, plus a clear status machine. Direct
requests (customer picks a worker) and open requests (workers respond) share one model.

### ADR-5 · Rule-based language assistant, no LLM call
**Why:** Category, date, time, count, budget and place can be extracted reliably with rules
for English, Hinglish and Hindi. That is free, instant, private and works offline. It never
invents values: anything missing is reported, and the customer confirms every field before
posting. The assistant never accepts work or agrees prices.
**Revisit:** if the miss rate on real requests is high, an LLM could be added behind the same
`/api/assist/parse` contract, still with mandatory confirmation.

### ADR-6 · Transparent, fair matching
**Why:** Workers depend on visibility for income. The score is explainable (reason codes shown
to customers), and it caps experience, uses a Bayesian rating and gives a small newcomer boost
so new workers are not locked out. No protected attributes are used. Unknown budget gets a
neutral score instead of zero.

### ADR-7 · Location without mandatory GPS
**Why:** Many users decline location permission or have weak signal. City / area / PIN are
enough. GPS is optional and only used to compute distances. Public distances are rounded to
0.5 km, and approximate (city-centroid) distances are labelled "approx.".

### ADR-8 · Polling, not WebSockets
**Why:** Render's free tier sleeps, and the message volume is small. The notification bell
polls every 30 s only while the tab is visible, and chat polls every 10 s while open. This
replaced v1's 500 ms polling. **Revisit:** add SSE or WebSockets when usage justifies it.

### ADR-9 · No payments, no paid verification, no SMS
**Why:** The owner did not approve paid services. Payment is settled directly between the
parties, which is said clearly in the UI. Password-reset OTPs are generated and rate-limited,
but delivery needs an SMS provider. Until one is approved, the code appears only in
development logs. No "verified" badge exists, because no verification happens.

### ADR-10 · Local development is isolated from production
**Why:** v1's frontend fell back to the production API and `.env` pointed at Atlas, so testing
locally wrote to live data. Now: no production fallback in the frontend, `dev:local` runs its
own MongoDB, Cloudinary is off locally unless explicitly enabled, and the seed script refuses
any non-localhost database.

### ADR-11 · Hindi as a first-class language
**Why:** Many target users are more comfortable in Hindi. The interface has an EN/हिन्दी
toggle (persisted), category names in both languages, and Hindi/Hinglish input in the
assistant. **Known gap:** some secondary text (examples, toasts, legal pages) is English only.
