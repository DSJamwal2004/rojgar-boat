# Product Gap Analysis

**Vision:** *Make it simple for someone to find a person who can do a job, and simple for someone who needs work to find an opportunity to earn.*

| Capability (vision) | Before (commit 528c24b) | Gap | Priority | Resolution in this rebuild |
|---|---|---|---|---|
| Customer finds a worker by service + place | Employer-only list of *all* workers, no filters | Missing | Critical | Public **Find Workers** search by category, skill, text, city/PIN, distance and availability, with a ranked "why this match" explanation |
| Customer asks a specific worker to do a job | Not possible | Missing | Critical | **Direct work request** from the worker's profile |
| Customer posts an open job for nearby workers | Jobs (GPS mandatory) | Partial | High | **Open work request**: GPS optional, city/PIN accepted, worker responds with an optional quote |
| Worker finds earning opportunities | Job list + "AI" + "GPS" lists | Partial | High | **Find Work** list matched on the worker's services, place and charges |
| Two sides communicate | None | Missing | Critical | Per-request **message thread** between the customer and each worker involved |
| Contact privacy | Phones exposed publicly | Broken | Critical | Phone shown only to the two parties after a request is **accepted** |
| Agree / negotiate | Accept / reject only | Partial | High | Worker can quote a charge and message. Customer **confirms** one worker. Neither side is auto-committed |
| Track to completion | No job status | Missing | High | Statuses: `open → assigned → in_progress → completed`, plus `cancelled` and `disputed` |
| Reviews & ratings | Fakeable rating endpoint | Broken | Critical | One review per completed request by its customer. Rating is recomputed from real reviews |
| Report / dispute / safety | None | Missing | High | Report a user or a request, mark a request disputed, admin review queue |
| Simple worker onboarding | 8 fields, GPS mandatory, age/gender | Too heavy | High | 3 quick steps (name+phone+PIN → pick services with icons → place & charges). Everything else is optional |
| Service categories | Free-text skills | Missing | High | 16 icon-led categories with Hindi names |
| Natural-language requests | None | Missing | Medium | Rule-based parser (English + Hinglish/Hindi keywords) proposes category, date, people, budget and place. The customer confirms before anything is sent |
| Local language | English only | Missing | Medium | English / हिन्दी toggle for core UI |
| Fair matching | Popularity/rating weighted | Weak | Medium | Transparent score with a new-worker neutral prior and a small discovery boost. No protected attributes used |
| Payments | None (disclaimer says off-platform) | n/a | — | Kept **off-platform** on purpose. No gateway was introduced |
| Verification | None | n/a | — | No verified badges shown. Phone OTP exists only for password reset (console in dev). No paid SMS |
