const express = require("express");
const Report = require("../models/Report");
const Worker = require("../models/Worker");
const Employer = require("../models/Employer");
const WorkRequest = require("../models/WorkRequest");
const Review = require("../models/Review");
const { requireAuth, requireAdmin } = require("../middlewares/auth");
const v = require("../services/validate");
const { recomputeWorkerRating } = require("../services/requestFlow");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/overview", async (req, res) => {
  const [workers, customers, requests, openReports] = await Promise.all([
    Worker.countDocuments(),
    Employer.countDocuments(),
    WorkRequest.countDocuments(),
    Report.countDocuments({ status: { $in: ["open", "reviewing"] } }),
  ]);
  res.json({ workers, customers, requests, openReports });
});

router.get("/reports", async (req, res) => {
  const status = v.oneOf(req.query.status, ["open", "reviewing", "resolved", "dismissed"], { label: "Status" });
  const items = await Report.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(100).lean();
  // Attach readable names for the targets.
  const out = [];
  for (const r of items) {
    let targetName = "";
    if (r.targetType === "worker") targetName = (await Worker.findById(r.target).select("name").lean())?.name || "";
    else if (r.targetType === "customer") targetName = (await Employer.findById(r.target).select("name").lean())?.name || "";
    else targetName = (await WorkRequest.findById(r.target).select("title").lean())?.title || "";
    out.push({ ...r, id: String(r._id), targetName });
  }
  res.json({ items: out });
});

router.put("/reports/:id", async (req, res) => {
  v.objectId(req.params.id, "Report");
  const status = v.oneOf(req.body?.status, ["open", "reviewing", "resolved", "dismissed"], { label: "Status", required: true });
  const adminNote = v.str(req.body?.adminNote, { max: 1000 });
  const r = await Report.findByIdAndUpdate(req.params.id, { status, ...(adminNote ? { adminNote } : {}) }, { new: true });
  if (!r) throw new v.HttpError(404, "Report not found");
  res.json({ report: r });
});

router.put("/users/:role/:id/suspend", async (req, res) => {
  const role = v.oneOf(req.params.role, ["worker", "customer"], { required: true, label: "Role" });
  v.objectId(req.params.id, "User");
  const Model = role === "worker" ? Worker : Employer;
  const u = await Model.findByIdAndUpdate(req.params.id, { isSuspended: Boolean(req.body?.suspended) }, { new: true });
  if (!u) throw new v.HttpError(404, "User not found");
  res.json({ id: String(u._id), isSuspended: u.isSuspended });
});

// Settle a disputed request after review.
router.put("/requests/:id/resolve", async (req, res) => {
  v.objectId(req.params.id, "Request");
  const status = v.oneOf(req.body?.status, ["completed", "cancelled"], { label: "Outcome", required: true });
  const r = await WorkRequest.findOne({ _id: req.params.id, status: "disputed" });
  if (!r) throw new v.HttpError(404, "No disputed request with this id");
  r.status = status;
  if (status === "completed") r.completedAt = r.completedAt || new Date();
  else r.cancelledAt = new Date();
  await r.save();
  res.json({ id: String(r._id), status: r.status });
});

router.put("/reviews/:id/hide", async (req, res) => {
  v.objectId(req.params.id, "Review");
  const r = await Review.findByIdAndUpdate(req.params.id, { isHidden: Boolean(req.body?.hidden) }, { new: true });
  if (!r) throw new v.HttpError(404, "Review not found");
  await recomputeWorkerRating(r.worker);
  res.json({ id: String(r._id), isHidden: r.isHidden });
});

module.exports = router;
