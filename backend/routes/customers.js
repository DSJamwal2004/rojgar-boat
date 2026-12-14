const express = require("express");
const mongoose = require("mongoose");
const Employer = require("../models/Employer");
const WorkRequest = require("../models/WorkRequest");
const { requireAuth, requireRole } = require("../middlewares/auth");
const { writeLimiter } = require("../middlewares/security");
const v = require("../services/validate");
const { customerPrivate } = require("../services/serialize");
const { upload, storeImage } = require("../services/uploads");

const router = express.Router();
router.use(requireAuth, requireRole("customer"));

router.get("/me", async (req, res) => {
  res.json(customerPrivate(await Employer.findById(req.user.id).lean()));
});

router.put("/me", writeLimiter, async (req, res) => {
  const b = req.body || {};
  const u = {};
  if (b.name !== undefined) u.name = v.str(b.name, { required: true, max: 60, label: "Name" });
  if (b.organization !== undefined) u.organization = v.str(b.organization, { max: 100, label: "Organisation" });
  if (b.email !== undefined) {
    u.email = v.str(b.email, { max: 120, label: "Email" });
    if (u.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email)) throw v.bad("Email looks wrong");
  }
  if (b.area !== undefined) u.area = v.str(b.area, { max: 80, label: "Area" });
  if (b.city !== undefined) u.city = v.str(b.city, { max: 60, label: "City" });
  if (b.pincode !== undefined) u.pincode = v.pincode(b.pincode);
  const c = await Employer.findByIdAndUpdate(req.user.id, u, { new: true, runValidators: true }).lean();
  res.json({ message: "Profile saved", customer: customerPrivate(c) });
});

router.post("/me/photo", writeLimiter, upload.single("photo"), async (req, res) => {
  const url = await storeImage(req.file, "rojgar-customer-profiles");
  const c = await Employer.findByIdAndUpdate(req.user.id, { profilePhotoUrl: url }, { new: true }).lean();
  res.json({ message: "Photo updated", url, customer: customerPrivate(c) });
});

router.get("/me/stats", async (req, res) => {
  const rows = await WorkRequest.aggregate([
    { $match: { customer: new mongoose.Types.ObjectId(req.user.id) } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  res.json({
    open: by.open || 0,
    assigned: by.assigned || 0,
    inProgress: by.in_progress || 0,
    completed: by.completed || 0,
    cancelled: by.cancelled || 0,
    disputed: by.disputed || 0,
  });
});

module.exports = router;
