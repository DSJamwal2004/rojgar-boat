# Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Owner / Status |
|---|---|---|---|---|---|
| R1 | Local testing writes to production Atlas/Render | High (before) | Critical | `npm run dev:local` uses an on-disk local MongoDB. The frontend defaults to the CRA proxy (`localhost:5000`) and never to Render | Mitigated |
| R2 | Worker/customer phone numbers leak publicly | High (before) | Critical | Public serializers strip phone and exact coords. The phone is revealed only to the two parties of an **accepted** response | Mitigated |
| R3 | Fake ratings | High (before) | High | Reviews require a completed request and are unique per (request, worker) | Mitigated |
| R4 | Brute force of OTP / login | Medium | High | `express-rate-limit` on auth and OTP routes, OTP attempt counter (5) | Mitigated |
| R5 | Mass assignment | High (before) | High | Allow-list updates in every controller | Mitigated |
| R6 | Missing `JWT_SECRET` in production | Low | Critical | Server refuses to start in production without it | Mitigated |
| R7 | Existing production data not in the new shape | Certain | Medium | New fields are optional and defaults are applied when read. Idempotent, non-destructive `migrate:legacy` script, plus a backup script | Mitigated (run is the owner's decision) |
| R8 | Scams, harassment or misleading requests between strangers | Medium | High | Report button on users/requests, dispute status, admin queue, contact hidden until acceptance, safety tips in UI | Partially mitigated (no identity verification) |
| R9 | NL parser misclassifies a request | Medium | Low | Parser output is always shown as editable suggestions that the customer must confirm | Mitigated |
| R10 | Paid services (SMS, LLM, Cloudinary) incur cost | — | Medium | No paid service is called by default. Photo upload falls back to local disk when Cloudinary keys are absent. OTP is logged only in non-production | Mitigated |
| R11 | Free-tier Render cold starts | High | Low | Unchanged. Documented in DEPLOYMENT.md | Accepted |
| R12 | Frontend on CRA (`react-scripts` unmaintained) | Medium | Medium | Kept to limit change scope. Migrating to Vite is listed as a follow-up | Accepted |
| R13 | Precise location privacy | Medium | Medium | Only city/area/PIN are shown publicly. Distances are rounded to 0.5 km and coordinates never leave the server | Mitigated |
| R14 | No real identity verification | Certain | Medium | No "verified" badge is shown anywhere. Terms state this clearly | Accepted |
