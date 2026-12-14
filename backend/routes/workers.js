const express = require("express");
const Worker = require("../models/Worker");
const WorkRequest = require("../models/WorkRequest");
const Response = require("../models/Response");
const Review = require("../models/Review");
const { requireAuth, optionalAuth, requireRole } = require("../middlewares/auth");
const { writeLimiter } = require("../middlewares/security");
const v = require("../services/validate");
const { workerPublic, workerPrivate, requestOut } = require("../services/serialize");
const { scoreWorker, scoreRequestForWorker, textMatches } = require("../services/matching");
const { detectCategory } = require("../services/nlParser");
const { upload, storeImage } = require("../services/uploads");
const { CATEGORY_KEYS } = require("../data/categories");

const router = express.Router();
const ACTIVE = { isActive: { $ne: false }, isSuspended: { $ne: true } };
const CANDIDATE_CAP = 1000;

function page(q) {
  const p = v.num(q.page, { min: 1, max: 1000, integer: true, label: "Page" }) || 1;
  const limit = v.num(q.limit, { min: 1, max: 50, integer: true, label: "Limit" }) || 12;
  return { p, limit };
}

// ---------- Search / discovery (public) ----------
router.get("/search", optionalAuth, async (req, res) => {
  const q = req.query;
  const category = v.oneOf(q.category, CATEGORY_KEYS, { label: "Category" });
  const text = v.str(q.q, { max: 200, label: "Search" });
  const { p, limit } = page(q);
  const budgetAmount = v.num(q.budget, { min: 0, max: 10000000, label: "Budget" });

  const need = {
    category,
    text,
    skills: v.strList(q.skills, { maxItems: 10, label: "Skills" }),
    place: {
      city: v.str(q.city, { max: 60 }),
      area: v.str(q.area, { max: 80 }),
      pincode: v.pincode(q.pincode),
      coords: v.coords(q.lat, q.lng),
    },
    date: v.dateOrUndefined(q.date),
    budget: budgetAmount !== undefined ? { amount: budgetAmount, unit: v.oneOf(q.budgetUnit, ["hour", "day", "job"], { fallback: "day" }) } : null,
    radiusKm: v.num(q.radius, { min: 1, max: 200, label: "Distance" }),
    availableOnly: q.availableOnly === "true" || q.availableOnly === "1",
  };

  const filter = { ...ACTIVE };
  let textCats = [];
  if (category) filter.services = category;
  else if (text) {
    const d = detectCategory(text.toLowerCase());
    if (d.category && d.confidence !== "low") textCats = [d.category];
  }

  const candidates = await Worker.find(filter).sort({ lastActiveAt: -1 }).limit(CANDIDATE_CAP).lean();
  const scored = [];
  for (const w of candidates) {
    if (!category && text && !textMatches(w, text, textCats)) continue;
    const s = scoreWorker(w, { ...need, category: category || (textCats[0] && (w.services || []).includes(textCats[0]) ? textCats[0] : undefined) });
    if (!s) continue;
    scored.push({ w, ...s });
  }
  // Ties broken by recent activity, not by popularity.
  scored.sort((a, b) => b.score - a.score || new Date(b.w.lastActiveAt || 0) - new Date(a.w.lastActiveAt || 0));

  const total = scored.length;
  const items = scored.slice((p - 1) * limit, p * limit).map((s) => ({
    worker: workerPublic(s.w),
    match: { score: s.score, reasons: s.reasons, distanceKm: s.distanceKm, distanceApprox: s.distanceApprox },
  }));
  res.json({ items, total, page: p, pages: Math.max(1, Math.ceil(total / limit)), interpretedCategory: category || textCats[0] || null });
});

// ---------- Own profile ----------
router.get("/me", requireAuth, requireRole("worker"), async (req, res) => {
  const w = await Worker.findById(req.user.id).lean();
  res.json(workerPrivate(w));
});

router.put("/me", requireAuth, requireRole("worker"), writeLimiter, async (req, res) => {
  const b = req.body || {};
  const u = {};
  if (b.name !== undefined) u.name = v.str(b.name, { required: true, max: 60, label: "Name" });
  if (b.services !== undefined) {
    u.services = v.strList(b.services, { allowed: CATEGORY_KEYS, maxItems: 6, label: "Services" });
    if (!u.services.length) throw v.bad("Choose at least one type of work you do");
  }
  if (b.skills !== undefined) u.skills = v.strList(b.skills, { maxItems: 20, maxLen: 40, label: "Skills" });
  if (b.experienceYears !== undefined) u.experienceYears = v.num(b.experienceYears, { min: 0, max: 60, label: "Experience" }) || 0;
  if (b.bio !== undefined) u.bio = v.str(b.bio, { max: 500, label: "About you" });
  if (b.languages !== undefined) u.languages = v.strList(b.languages, { maxItems: 8, maxLen: 20, label: "Languages" });
  if (b.area !== undefined) u.area = v.str(b.area, { max: 80, label: "Area" });
  if (b.city !== undefined) u.city = v.str(b.city, { max: 60, label: "City" });
  if (b.pincode !== undefined) u.pincode = v.pincode(b.pincode);
  if (b.travelRadiusKm !== undefined) u.travelRadiusKm = v.num(b.travelRadiusKm, { min: 1, max: 100, label: "Travel distance" });
  if (b.chargeAmount !== undefined || b.chargeUnit !== undefined) {
    const amount = v.num(b.chargeAmount, { min: 0, max: 1000000, label: "Charge" });
    u.charge = amount === undefined ? undefined : { amount, unit: v.oneOf(b.chargeUnit, ["hour", "day", "job"], { fallback: "day" }) };
  }
  if (b.clearGps === true) u.locationCoords = undefined;
  else if (b.latitude !== undefined || b.longitude !== undefined) u.locationCoords = v.coords(b.latitude, b.longitude);
  if (b.isActive !== undefined) u.isActive = Boolean(b.isActive);
  u.lastActiveAt = new Date();

  const w = await Worker.findById(req.user.id);
  for (const [k, val] of Object.entries(u)) w.set(k, val);
  if (!w.city && !w.pincode) throw v.bad("Keep at least your city or PIN code so customers can find you");
  await w.save();
  res.json({ message: "Profile saved", worker: workerPrivate(w.toObject()) });
});

router.put("/me/availability", requireAuth, requireRole("worker"), writeLimiter, async (req, res) => {
  const b = req.body || {};
  const w = await Worker.findById(req.user.id);
  if (b.status !== undefined) w.availability.status = v.oneOf(b.status, ["available", "busy", "away"], { label: "Availability" });
  if (b.days !== undefined) {
    const days = (Array.isArray(b.days) ? b.days : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    w.availability.days = [...new Set(days)].sort();
  }
  if (b.note !== undefined) w.availability.note = v.str(b.note, { max: 120, label: "Note" });
  w.lastActiveAt = new Date();
  await w.save();
  res.json({ message: "Availability updated", availability: w.availability });
});

router.post("/me/photo", requireAuth, requireRole("worker"), writeLimiter, upload.single("photo"), async (req, res) => {
  const url = await storeImage(req.file, "rojgar-worker-profiles");
  const w = await Worker.findByIdAndUpdate(req.user.id, { profilePhotoUrl: url }, { new: true }).lean();
  res.json({ message: "Photo updated", url, worker: workerPrivate(w) });
});

router.post("/me/work-photos", requireAuth, requireRole("worker"), writeLimiter, upload.single("photo"), async (req, res) => {
  const w = await Worker.findById(req.user.id);
  if ((w.workPhotos || []).length >= 8) throw v.bad("You can add up to 8 work photos. Remove one first.");
  const url = await storeImage(req.file, "rojgar-work-photos");
  w.workPhotos.push(url);
  await w.save();
  res.json({ message: "Work photo added", workPhotos: w.workPhotos });
});

router.delete("/me/work-photos/:index", requireAuth, requireRole("worker"), async (req, res) => {
  const i = v.num(req.params.index, { min: 0, max: 20, integer: true, required: true, label: "Photo" });
  const w = await Worker.findById(req.user.id);
  if (i >= w.workPhotos.length) throw new v.HttpError(404, "Photo not found");
  w.workPhotos.splice(i, 1);
  await w.save();
  res.json({ message: "Photo removed", workPhotos: w.workPhotos });
});

router.get("/me/stats", requireAuth, requireRole("worker"), async (req, res) => {
  const rows = await Response.aggregate([
    { $match: { worker: new (require("mongoose").Types.ObjectId)(req.user.id) } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  const w = await Worker.findById(req.user.id).select("ratingAvg ratingCount completedJobs").lean();
  res.json({
    invitations: by.invited || 0,
    interested: by.interested || 0,
    accepted: by.accepted || 0,
    completedJobs: w.completedJobs || 0,
    ratingAvg: w.ratingCount ? Math.round(w.ratingAvg * 10) / 10 : null,
    ratingCount: w.ratingCount || 0,
  });
});

// ---------- Find work: open requests that fit this worker ----------
router.get("/me/opportunities", requireAuth, requireRole("worker"), async (req, res) => {
  const { p, limit } = page(req.query);
  const onlyCategory = v.oneOf(req.query.category, CATEGORY_KEYS, { label: "Category" });
  const w = await Worker.findById(req.user.id).lean();
  const services = onlyCategory ? [onlyCategory] : w.services || [];
  const reqs = await WorkRequest.find({ mode: "open", status: "open", category: { $in: services } })
    .sort({ createdAt: -1 })
    .limit(500)
    .populate("customer", "name city area createdAt")
    .lean();
  const mine = await Response.find({ worker: w._id, request: { $in: reqs.map((r) => r._id) } }).select("request status").lean();
  const myStatus = Object.fromEntries(mine.map((m) => [String(m.request), m.status]));

  const scored = [];
  for (const r of reqs) {
    const s = scoreRequestForWorker(r, w);
    if (s) scored.push({ r, ...s });
  }
  scored.sort((a, b) => b.score - a.score || new Date(b.r.createdAt) - new Date(a.r.createdAt));
  const total = scored.length;
  res.json({
    items: scored.slice((p - 1) * limit, p * limit).map((s) => ({
      request: requestOut(s.r),
      match: { score: s.score, reasons: s.reasons, distanceKm: s.distanceKm, distanceApprox: s.distanceApprox },
      myResponse: myStatus[String(s.r._id)] || null,
    })),
    total,
    page: p,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

// ---------- Public profile ----------
router.get("/:id", optionalAuth, async (req, res) => {
  v.objectId(req.params.id, "Worker");
  const w = await Worker.findOne({ _id: req.params.id, isSuspended: { $ne: true } }).lean();
  if (!w) throw new v.HttpError(404, "Worker not found");
  const reviews = await Review.find({ worker: w._id, isHidden: { $ne: true } })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("customer", "name")
    .lean();
  res.json({
    worker: workerPublic(w),
    reviews: reviews.map((r) => ({
      id: String(r._id),
      rating: r.rating,
      comment: r.comment,
      customerName: r.customer ? r.customer.name.split(" ")[0] : "Customer",
      createdAt: r.createdAt,
    })),
  });
});

module.exports = router;
