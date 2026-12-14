const express = require("express");
const WorkRequest = require("../models/WorkRequest");
const Response = require("../models/Response");
const Worker = require("../models/Worker");
const Review = require("../models/Review");
const Report = require("../models/Report");
const { requireAuth, requireRole } = require("../middlewares/auth");
const { writeLimiter } = require("../middlewares/security");
const v = require("../services/validate");
const { requestOut, responseOut, customerPublic } = require("../services/serialize");
const flow = require("../services/requestFlow");
const { notify } = require("../services/notify");
const { CATEGORY_KEYS, byKey } = require("../data/categories");
const { REPORT_REASONS } = require("../models/Report");

const router = express.Router();
router.use(requireAuth);

function readRequestBody(b, { partial = false } = {}) {
  const out = {};
  const has = (k) => !partial || b[k] !== undefined;
  if (has("category")) out.category = v.oneOf(b.category, CATEGORY_KEYS, { label: "Type of work", required: true });
  if (has("title")) out.title = v.str(b.title, { max: 100, label: "Title" }) || (out.category ? `${byKey[out.category].name} needed` : "");
  if (has("description")) out.description = v.str(b.description, { max: 1500, label: "Description" });
  if (has("skills")) out.skills = v.strList(b.skills, { maxItems: 10, maxLen: 40, label: "Skills" });
  if (has("area")) out.area = v.str(b.area, { max: 80, label: "Area" });
  if (has("city")) out.city = v.str(b.city, { max: 60, label: "City" });
  if (has("pincode")) out.pincode = v.pincode(b.pincode);
  if (b.latitude !== undefined || b.longitude !== undefined) out.coords = v.coords(b.latitude, b.longitude);
  if (has("preferredDate")) {
    out.preferredDate = v.dateOrUndefined(b.preferredDate, "Date");
    if (out.preferredDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (out.preferredDate < today) throw v.bad("The date can't be in the past");
    }
  }
  if (has("timeOfDay")) out.timeOfDay = v.oneOf(b.timeOfDay, ["", "morning", "afternoon", "evening", "flexible"], { fallback: "" });
  if (has("duration")) out.duration = v.str(b.duration, { max: 60, label: "Duration" });
  if (has("workersNeeded")) out.workersNeeded = v.num(b.workersNeeded, { min: 1, max: 50, integer: true, label: "Workers needed" }) || 1;
  if (has("budgetAmount")) {
    const amount = v.num(b.budgetAmount, { min: 0, max: 10000000, label: "Budget" });
    out.budget = amount === undefined ? undefined : { amount, unit: v.oneOf(b.budgetUnit, ["hour", "day", "job"], { fallback: "job" }) };
  }
  if (has("contactPreference")) out.contactPreference = v.oneOf(b.contactPreference, ["in_app", "call_after_accept"], { fallback: "call_after_accept" });
  return out;
}

async function inviteWorker(request, workerId, note) {
  v.objectId(String(workerId), "Worker");
  const w = await Worker.findOne({ _id: workerId, isSuspended: { $ne: true }, isActive: { $ne: false } }).select("name services").lean();
  if (!w) throw new v.HttpError(404, "Worker not found");
  const existing = await Response.findOne({ request: request._id, worker: w._id });
  if (existing) {
    if (existing.status === "interested") return flow.agree(existing, request, "customer").then(() => existing);
    throw flow.conflict(`${w.name} is already on this request.`);
  }
  const resp = await Response.create({ request: request._id, worker: w._id, initiatedBy: "customer", status: "invited", note: note || "" });
  await notify("worker", w._id, `New work request: "${request.title}"${request.city ? ` in ${request.city}` : ""}. Tap to accept or decline.`, { type: "request", link: flow.link(request) });
  return resp;
}

// ---------- Create ----------
router.post("/", requireRole("customer"), writeLimiter, async (req, res) => {
  const b = req.body || {};
  const data = readRequestBody(b);
  if (!data.city && !data.pincode && !data.coords) throw v.bad("Add your area, city or PIN code so workers know where the work is");
  const inviteIds = v.strList(b.inviteWorkerIds || (b.inviteWorkerId ? [b.inviteWorkerId] : []), { maxItems: 10, maxLen: 30, label: "Workers" });
  const mode = inviteIds.length && b.mode !== "open" ? "direct" : "open";
  const request = await WorkRequest.create({ ...data, customer: req.user.id, mode });
  const invited = [];
  for (const wid of inviteIds) invited.push(await inviteWorker(request, wid, v.str(b.note, { max: 500 })));
  res.status(201).json({ request: requestOut(request.toObject(), { includePrivate: true }), invited: invited.length });
});

// ---------- Lists ----------
router.get("/customer", requireRole("customer"), async (req, res) => {
  const status = v.oneOf(req.query.status, WorkRequest.REQUEST_STATUSES, { label: "Status" });
  const filter = { customer: req.user.id, ...(status ? { status } : {}) };
  const reqs = await WorkRequest.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
  const counts = await Response.aggregate([
    { $match: { request: { $in: reqs.map((r) => r._id) } } },
    { $group: { _id: { r: "$request", s: "$status" }, n: { $sum: 1 } } },
  ]);
  const by = {};
  for (const c of counts) {
    by[c._id.r] = by[c._id.r] || {};
    by[c._id.r][c._id.s] = c.n;
  }
  res.json({
    items: reqs.map((r) => ({ ...requestOut(r, { includePrivate: true }), responseCounts: by[r._id] || {} })),
  });
});

router.get("/worker", requireRole("worker"), async (req, res) => {
  const bucket = v.oneOf(req.query.bucket, ["new", "active", "past"], { fallback: "new" });
  const resps = await Response.find({ worker: req.user.id }).sort({ updatedAt: -1 }).limit(200)
    .populate({ path: "request", populate: { path: "customer", select: "name city area createdAt" } })
    .lean();
  const pick = resps.filter((x) => {
    if (!x.request) return false;
    const rs = x.request.status;
    if (bucket === "new") return flow.PENDING.includes(x.status) && rs === "open";
    if (bucket === "active") return x.status === "accepted" && ["assigned", "in_progress", "open", "disputed"].includes(rs);
    return !(flow.PENDING.includes(x.status) && rs === "open") && !(x.status === "accepted" && ["assigned", "in_progress", "open", "disputed"].includes(rs));
  });
  res.json({ items: pick.map((x) => ({ ...responseOut({ ...x, worker: x.worker }), request: requestOut(x.request) })) });
});

// ---------- Detail ----------
router.get("/:id", async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  await r.populate("customer", "name city area createdAt phone");
  const owner = req.user.role === "customer" && String(r.customer._id) === req.user.id;

  if (owner) {
    const resps = await Response.find({ request: r._id }).sort({ createdAt: 1 }).populate("worker").lean();
    const reviews = await Review.find({ request: r._id }).lean();
    return res.json({
      viewer: "customer",
      request: requestOut({ ...r.toObject(), customer: r.customer }, { includePrivate: true }),
      responses: resps.map((x) => ({
        ...responseOut(x),
        contactPhone: x.status === "accepted" && r.status !== "cancelled" ? x.worker?.phone : null,
        myReview: reviews.find((rv) => String(rv.worker) === String(x.worker?._id)) || null,
      })),
    });
  }

  if (req.user.role === "worker") {
    const mine = await Response.findOne({ request: r._id, worker: req.user.id }).lean();
    if (!mine && !(r.mode === "open" && r.status === "open")) throw new v.HttpError(404, "Request not found");
    const reveal = mine && mine.status === "accepted" && r.status !== "cancelled";
    return res.json({
      viewer: "worker",
      request: requestOut({ ...r.toObject(), customer: r.customer }),
      customer: customerPublic(r.customer),
      myResponse: mine ? responseOut(mine) : null,
      contactPhone: reveal ? r.customer.phone : null,
      isAssigned: flow.isAssigned(req.user, r),
    });
  }
  throw new v.HttpError(404, "Request not found");
});

// ---------- Customer edits / invites ----------
router.put("/:id", requireRole("customer"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r)) throw flow.forbidden();
  if (r.status !== "open") throw flow.conflict("Only open requests can be edited.");
  const data = readRequestBody(req.body || {}, { partial: true });
  if (data.workersNeeded !== undefined && data.workersNeeded < r.assignedWorkers.length) throw v.bad("You already have more workers confirmed than that");
  if (req.body?.mode !== undefined) data.mode = v.oneOf(req.body.mode, ["direct", "open"], { label: "Visibility" });
  for (const [k, val] of Object.entries(data)) r.set(k, val);
  await r.save();
  res.json({ request: requestOut(r.toObject(), { includePrivate: true }) });
});

router.post("/:id/invite", requireRole("customer"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r)) throw flow.forbidden();
  if (r.status !== "open") throw flow.conflict("This request is not open any more.");
  const resp = await inviteWorker(r, req.body?.workerId, v.str(req.body?.note, { max: 500 }));
  res.status(201).json({ response: responseOut(resp.toObject ? resp.toObject() : resp) });
});

// ---------- Worker responds to an open request ----------
router.post("/:id/respond", requireRole("worker"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (r.mode !== "open" || r.status !== "open") throw flow.conflict("This request is not taking responses.");
  const w = await Worker.findById(req.user.id).select("services name").lean();
  if (!(w.services || []).includes(r.category)) throw v.bad(`Add "${byKey[r.category].name}" to your services to respond to this request.`);
  if (await Response.exists({ request: r._id, worker: w._id })) throw flow.conflict("You have already responded to this request.");
  const amount = v.num(req.body?.quoteAmount, { min: 0, max: 10000000, label: "Your price" });
  const resp = await Response.create({
    request: r._id,
    worker: w._id,
    initiatedBy: "worker",
    status: "interested",
    note: v.str(req.body?.note, { max: 500, label: "Message" }),
    quote: amount === undefined ? undefined : { amount, unit: v.oneOf(req.body?.quoteUnit, ["hour", "day", "job"], { fallback: "job" }) },
  });
  await notify("customer", r.customer, `${w.name} is interested in "${r.title}".`, { type: "response", link: flow.link(r) });
  res.status(201).json({ response: responseOut(resp.toObject()) });
});

// ---------- Progress ----------
router.post("/:id/start", writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r) && !flow.isAssigned(req.user, r)) throw flow.forbidden();
  if (r.status !== "assigned" && !(r.status === "open" && r.assignedWorkers.length)) throw flow.conflict("Work can only start once a worker is confirmed.");
  r.status = "in_progress";
  r.startedAt = new Date();
  await r.save();
  await Response.updateMany({ request: r._id, status: { $in: flow.PENDING } }, { status: "not_selected", decidedAt: new Date() });
  if (req.user.role === "customer") for (const w of r.assignedWorkers) await notify("worker", w, `Work on "${r.title}" is marked as started.`, { link: flow.link(r) });
  else await notify("customer", r.customer, `Work on "${r.title}" has started.`, { link: flow.link(r) });
  res.json({ request: requestOut(r.toObject()) });
});

router.post("/:id/worker-done", requireRole("worker"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isAssigned(req.user, r)) throw flow.forbidden();
  if (!["assigned", "in_progress"].includes(r.status)) throw flow.conflict("This job is not active.");
  r.workerDoneAt = new Date();
  await r.save();
  await notify("customer", r.customer, `The worker says "${r.title}" is done. Please check and mark it complete.`, { type: "action", link: flow.link(r) });
  res.json({ request: requestOut(r.toObject()) });
});

router.post("/:id/complete", requireRole("customer"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r)) throw flow.forbidden();
  if (!["assigned", "in_progress"].includes(r.status)) throw flow.conflict("Only active jobs can be marked complete.");
  r.status = "completed";
  r.completedAt = new Date();
  await r.save();
  await Response.updateMany({ request: r._id, status: { $in: flow.PENDING } }, { status: "not_selected", decidedAt: new Date() });
  await Worker.updateMany({ _id: { $in: r.assignedWorkers } }, { $inc: { completedJobs: 1 } });
  for (const w of r.assignedWorkers) await notify("worker", w, `"${r.title}" is marked complete. Well done!`, { type: "success", link: flow.link(r) });
  res.json({ request: requestOut(r.toObject()) });
});

router.post("/:id/cancel", requireRole("customer"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r)) throw flow.forbidden();
  if (!["open", "assigned"].includes(r.status)) throw flow.conflict("Started or finished jobs can't be cancelled. Use 'Report a problem' instead.");
  r.status = "cancelled";
  r.cancelledAt = new Date();
  r.cancelReason = v.str(req.body?.reason, { max: 300, label: "Reason" });
  await r.save();
  const affected = await Response.find({ request: r._id, status: { $in: [...flow.PENDING, "accepted"] } });
  for (const x of affected) {
    x.status = "not_selected";
    x.decidedAt = new Date();
    await x.save();
    await notify("worker", x.worker, `The customer cancelled "${r.title}".`, { type: "warning", link: flow.link(r) });
  }
  res.json({ request: requestOut(r.toObject()) });
});

router.post("/:id/dispute", writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r) && !flow.isAssigned(req.user, r)) throw flow.forbidden();
  if (!["assigned", "in_progress", "completed"].includes(r.status)) throw flow.conflict("Disputes can be raised only for confirmed jobs.");
  const reason = v.oneOf(req.body?.reason, REPORT_REASONS, { label: "Reason", required: true });
  const details = v.str(req.body?.details, { max: 1000, label: "Details" });
  const prev = r.status;
  r.status = "disputed";
  await r.save();
  await Report.create({
    reporterRole: req.user.role,
    reporter: req.user.id,
    targetType: "request",
    target: r._id,
    request: r._id,
    reason,
    details: `[status before dispute: ${prev}] ${details}`,
    isDispute: true,
  });
  if (req.user.role === "customer") for (const w of r.assignedWorkers) await notify("worker", w, `The customer raised a problem on "${r.title}". Our team will review it.`, { type: "warning", link: flow.link(r) });
  else await notify("customer", r.customer, `The worker raised a problem on "${r.title}". Our team will review it.`, { type: "warning", link: flow.link(r) });
  res.json({ request: requestOut(r.toObject()), message: "Problem reported. Our team will look into it." });
});

// ---------- Reviews ----------
router.post("/:id/reviews", requireRole("customer"), writeLimiter, async (req, res) => {
  const r = await flow.loadRequest(req.params.id);
  if (!flow.isOwner(req.user, r)) throw flow.forbidden();
  if (r.status !== "completed") throw flow.conflict("You can review a worker after the job is marked complete.");
  const workerId = v.objectId(String(req.body?.workerId || ""), "Worker");
  if (!r.assignedWorkers.some((w) => String(w) === workerId)) throw v.bad("This worker did not work on this job.");
  const rating = v.num(req.body?.rating, { min: 1, max: 5, integer: true, required: true, label: "Rating" });
  const comment = v.str(req.body?.comment, { max: 500, label: "Comment" });
  if (await Review.exists({ request: r._id, worker: workerId })) throw flow.conflict("You have already reviewed this worker for this job.");
  const review = await Review.create({ request: r._id, worker: workerId, customer: req.user.id, rating, comment });
  await flow.recomputeWorkerRating(workerId);
  await notify("worker", workerId, `You received a ${rating}★ review for "${r.title}".`, { type: "review", link: `/workers/${workerId}` });
  res.status(201).json({ review: { id: String(review._id), rating, comment } });
});

module.exports = router;
