// Transparent, deterministic matching.
//
// Hard filters (a worker is excluded if they fail any):
//   - must offer the requested service category (when one is given)
//   - must not be suspended / inactive
//   - if a distance is known and a radius is requested, must be inside it
//   - "available only" filter, when asked
//
// Score (0–100) = sum of the parts below. Every part that contributes adds a
// human-readable reason so the UI can explain *why* someone is shown.
//   location      up to 30
//   availability  up to 20
//   skills        up to 15
//   budget fit    up to 15 (neutral 7 when unknown — no penalty for missing data)
//   experience    up to 10 (capped at 10 years — long careers don't bury newcomers)
//   reviews       up to 10 (Bayesian average with a neutral prior, so a worker
//                 with no reviews scores like an average worker, not zero)
//   newcomer      +3 discovery boost for workers who joined < 45 days ago and have no reviews yet
//
// Protected / unrelated attributes (age, gender, religion, photo, name) are never used.

const { proximity, publicDistance } = require("./location");

const PRIOR_MEAN = 4.0;
const PRIOR_WEIGHT = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

const lc = (s) => String(s || "").toLowerCase();

function locationPart(prox, radiusKm) {
  if (prox.distanceKm !== null && !prox.approx) {
    const d = prox.distanceKm;
    const r = Math.max(radiusKm || 10, 1);
    const pts = d <= 1 ? 30 : Math.max(0, Math.round(30 * (1 - d / (r * 1.5))));
    return { pts, reason: { code: "distance", km: publicDistance(d) } };
  }
  if (prox.samePincode) return { pts: 28, reason: { code: "same_pincode" } };
  if (prox.sameArea) return { pts: 26, reason: { code: "same_area" } };
  if (prox.nearPincode) return { pts: 20, reason: { code: "near_pincode" } };
  if (prox.sameCity) return { pts: 18, reason: { code: "same_city" } };
  if (prox.distanceKm !== null) {
    const d = prox.distanceKm;
    const pts = d < 25 ? 14 : d < 60 ? 8 : 0;
    return pts ? { pts, reason: { code: "approx_distance", km: Math.round(d) } } : { pts: 0, reason: null };
  }
  return { pts: 0, reason: null };
}

function availabilityPart(worker, date) {
  const status = worker.availability?.status || "available";
  if (status === "away") return { pts: 0, reason: { code: "away" } };
  if (date) {
    const day = new Date(date).getDay();
    const days = worker.availability?.days || [0, 1, 2, 3, 4, 5, 6];
    if (!days.includes(day)) return { pts: 2, reason: { code: "not_usual_day" } };
    return status === "available"
      ? { pts: 20, reason: { code: "available_on_day" } }
      : { pts: 8, reason: { code: "busy_now" } };
  }
  return status === "available" ? { pts: 20, reason: { code: "available_now" } } : { pts: 6, reason: { code: "busy_now" } };
}

function skillsPart(workerSkills, wanted, text) {
  const ws = (workerSkills || []).map(lc);
  const hits = new Set();
  for (const s of wanted || []) {
    const k = lc(s);
    if (ws.some((w) => w.includes(k) || k.includes(w))) hits.add(s);
  }
  const t = lc(text);
  if (t) for (const s of workerSkills || []) if (t.includes(lc(s))) hits.add(s);
  if (!hits.size) return { pts: 0, reason: null, hits: [] };
  const list = [...hits].slice(0, 3);
  return { pts: Math.min(15, 6 + hits.size * 4), reason: { code: "skills", skills: list }, hits: list };
}

function budgetPart(charge, budget) {
  if (!budget || budget.amount == null || !charge || charge.amount == null) return { pts: 7, reason: null };
  if ((charge.unit || "day") !== (budget.unit || "job")) return { pts: 7, reason: null };
  if (charge.amount <= budget.amount) return { pts: 15, reason: { code: "within_budget" } };
  if (charge.amount <= budget.amount * 1.2) return { pts: 8, reason: { code: "near_budget" } };
  return { pts: 0, reason: { code: "above_budget" } };
}

function experiencePart(years) {
  const y = Math.max(0, Number(years) || 0);
  const pts = Math.round((Math.min(y, 10) / 10) * 10);
  return { pts, reason: y >= 1 ? { code: "experience", years: y } : null };
}

function reviewPart(avg, count) {
  const n = count || 0;
  const bayes = (PRIOR_MEAN * PRIOR_WEIGHT + (avg || 0) * n) / (PRIOR_WEIGHT + n);
  const pts = Math.round(Math.max(0, Math.min(10, ((bayes - 1) / 4) * 10)));
  return { pts, reason: n ? { code: "reviews", avg: Math.round(avg * 10) / 10, count: n } : { code: "new_worker" } };
}

/**
 * Score one worker against a need.
 * need: { category, skills[], text, place:{city,area,pincode,coords}, date, budget, radiusKm }
 */
function scoreWorker(worker, need = {}) {
  const reasons = [];
  if (need.category) {
    if (!(worker.services || []).includes(need.category)) return null;
    reasons.push({ code: "offers_service", category: need.category });
  }

  const prox = proximity(need.place || {}, worker);
  const radius = need.radiusKm || null;
  if (radius && prox.distanceKm !== null && prox.distanceKm > radius + (prox.approx ? 15 : 0)) return null;
  if (need.availableOnly && (worker.availability?.status || "available") !== "available") return null;

  const parts = [
    locationPart(prox, worker.travelRadiusKm),
    availabilityPart(worker, need.date),
    skillsPart(worker.skills, need.skills, need.text),
    budgetPart(worker.charge, need.budget),
    experiencePart(worker.experienceYears),
    reviewPart(worker.ratingAvg, worker.ratingCount),
  ];
  let score = 0;
  for (const p of parts) {
    score += p.pts;
    if (p.reason) reasons.push(p.reason);
  }
  const joined = worker.createdAt ? new Date(worker.createdAt).getTime() : Date.now();
  if (!worker.ratingCount && Date.now() - joined < 45 * DAY_MS) {
    score += 3;
    reasons.push({ code: "newcomer_boost" });
  }
  return {
    score: Math.min(100, score),
    reasons,
    distanceKm: prox.distanceKm === null ? null : publicDistance(prox.distanceKm),
    distanceApprox: prox.distanceKm === null ? null : prox.approx,
  };
}

// Free-text relevance used when no category is chosen (name / skills / bio / services).
function textMatches(worker, q, categoryKeysForText = []) {
  const t = lc(q).trim();
  if (!t) return true;
  if (categoryKeysForText.some((k) => (worker.services || []).includes(k))) return true;
  const hay = [worker.name, worker.bio, ...(worker.skills || []), ...(worker.services || [])].map(lc).join(" ");
  return t.split(/\s+/).filter((w) => w.length > 2).some((w) => hay.includes(w));
}

/**
 * Score an open work request for a worker (the "Find work" list).
 */
function scoreRequestForWorker(request, worker) {
  if (!(worker.services || []).includes(request.category)) return null;
  const reasons = [{ code: "offers_service", category: request.category }];
  const prox = proximity(worker, request);
  const travel = worker.travelRadiusKm || 10;
  if (prox.distanceKm !== null && !prox.approx && prox.distanceKm > travel * 2.5) return null;

  const loc = locationPart(prox, travel);
  const skills = skillsPart(worker.skills, request.skills, `${request.title} ${request.description}`);
  const budget = budgetPart(worker.charge, request.budget);
  let score = loc.pts + skills.pts + budget.pts + 25;
  if (loc.reason) reasons.push(loc.reason);
  if (skills.reason) reasons.push(skills.reason);
  if (budget.reason) reasons.push(budget.reason);

  if (request.preferredDate) {
    const days = worker.availability?.days || [0, 1, 2, 3, 4, 5, 6];
    if (days.includes(new Date(request.preferredDate).getDay())) {
      score += 10;
      reasons.push({ code: "fits_your_days" });
    }
  }
  const ageHours = (Date.now() - new Date(request.createdAt || Date.now()).getTime()) / 3.6e6;
  if (ageHours < 48) {
    score += 5;
    reasons.push({ code: "fresh" });
  }
  return {
    score: Math.min(100, score),
    reasons,
    distanceKm: prox.distanceKm === null ? null : publicDistance(prox.distanceKm),
    distanceApprox: prox.distanceKm === null ? null : prox.approx,
  };
}

module.exports = { scoreWorker, scoreRequestForWorker, textMatches };
