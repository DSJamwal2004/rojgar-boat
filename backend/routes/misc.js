// Notifications, reports, meta data (categories, cities) and the request assistant.
const express = require("express");
const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const Report = require("../models/Report");
const Worker = require("../models/Worker");
const Employer = require("../models/Employer");
const WorkRequest = require("../models/WorkRequest");
const { requireAuth } = require("../middlewares/auth");
const { writeLimiter } = require("../middlewares/security");
const v = require("../services/validate");
const { parseRequest } = require("../services/nlParser");
const { CATEGORIES } = require("../data/categories");
const { CITIES } = require("../data/cities");
const { REPORT_REASONS } = require("../models/Report");

const router = express.Router();

// ---------- Meta (public, cacheable) ----------
router.get("/meta/categories", (req, res) => {
  res.set("Cache-Control", "public, max-age=3600");
  res.json(CATEGORIES.map(({ keywords, ...c }) => c));
});

router.get("/meta/cities", (req, res) => {
  res.set("Cache-Control", "public, max-age=3600");
  res.json(CITIES.map((c) => c.name));
});

router.get("/meta/stats", async (req, res) => {
  // Real counts only. Used on the home page.
  const [workers, completed] = await Promise.all([
    Worker.countDocuments({ isSuspended: { $ne: true }, isActive: { $ne: false } }),
    WorkRequest.countDocuments({ status: "completed" }),
  ]);
  res.set("Cache-Control", "public, max-age=60");
  res.json({ workers, completedJobs: completed, categories: CATEGORIES.length });
});

// ---------- Request assistant (public: visitors can try it before signing up) ----------
router.post("/assist/parse", writeLimiter, (req, res) => {
  const text = v.str(req.body?.text, { max: 1500, label: "Description" });
  res.json(parseRequest(text));
});

// ---------- Notifications ----------
router.get("/notifications", requireAuth, async (req, res) => {
  const filter = { userRole: req.user.role, user: req.user.id };
  const [items, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);
  res.json({
    unread,
    items: items.map((n) => ({ id: String(n._id), message: n.message, type: n.type, link: n.link, isRead: n.isRead, createdAt: n.createdAt })),
  });
});

router.put("/notifications/read-all", requireAuth, async (req, res) => {
  await Notification.updateMany({ userRole: req.user.role, user: req.user.id, isRead: false }, { isRead: true });
  res.json({ ok: true });
});

router.put("/notifications/:id/read", requireAuth, async (req, res) => {
  v.objectId(req.params.id, "Notification");
  await Notification.updateOne({ _id: req.params.id, userRole: req.user.role, user: req.user.id }, { isRead: true });
  res.json({ ok: true });
});

// ---------- Reports (safety) ----------
router.post("/reports", requireAuth, writeLimiter, async (req, res) => {
  const b = req.body || {};
  const targetType = v.oneOf(b.targetType, ["worker", "customer", "request"], { label: "What you are reporting", required: true });
  const target = v.objectId(String(b.targetId || ""), "Target");
  const Model = targetType === "worker" ? Worker : targetType === "customer" ? Employer : WorkRequest;
  if (!(await Model.exists({ _id: target }))) throw new v.HttpError(404, "Not found");
  if (targetType === req.user.role && target === req.user.id) throw v.bad("You can't report yourself");
  const recent = await Report.countDocuments({ reporter: req.user.id, createdAt: { $gt: new Date(Date.now() - 24 * 3600 * 1000) } });
  if (recent >= 10) throw new v.HttpError(429, "You have sent many reports today. Our team will review them.");
  await Report.create({
    reporterRole: req.user.role,
    reporter: req.user.id,
    targetType,
    target,
    request: targetType === "request" ? target : mongoose.isValidObjectId(b.requestId) ? b.requestId : undefined,
    reason: v.oneOf(b.reason, REPORT_REASONS, { label: "Reason", required: true }),
    details: v.str(b.details, { max: 1000, label: "Details" }),
  });
  res.status(201).json({ message: "Thank you. Our team will review this report." });
});

module.exports = router;
