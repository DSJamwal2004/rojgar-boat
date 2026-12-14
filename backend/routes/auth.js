const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const Worker = require("../models/Worker");
const Employer = require("../models/Employer");
const { signToken, requireAuth } = require("../middlewares/auth");
const { authLimiter, otpLimiter } = require("../middlewares/security");
const v = require("../services/validate");
const { workerPrivate, customerPrivate } = require("../services/serialize");
const { CATEGORY_KEYS } = require("../data/categories");
const { config } = require("../config/env");

const router = express.Router();

const modelFor = (role) => (role === "worker" ? Worker : Employer);
const serialize = (role, u) => (role === "worker" ? workerPrivate(u) : customerPrivate(u));
const roleOf = (value) => {
  const r = value === "employer" ? "customer" : value;
  return v.oneOf(r, ["worker", "customer"], { label: "Account type", required: true });
};

function password(p) {
  if (typeof p !== "string" || p.length < 6) throw v.bad("Password must be at least 6 letters or numbers");
  if (p.length > 100) throw v.bad("Password is too long");
  return p;
}

// ---------- Register ----------
router.post("/register", authLimiter, async (req, res) => {
  const b = req.body || {};
  const role = roleOf(b.role);
  const Model = modelFor(role);
  const phone = v.phone(b.phone);
  const pw = password(b.password);
  const name = v.str(b.name, { required: true, max: 60, label: "Name" });

  if (await Model.exists({ phone })) {
    throw new v.HttpError(409, "This mobile number is already registered. Please log in instead.");
  }

  const base = {
    name,
    phone,
    password: await bcrypt.hash(pw, 10),
    area: v.str(b.area, { max: 80, label: "Area" }),
    city: v.str(b.city, { max: 60, label: "City" }),
    pincode: v.pincode(b.pincode),
  };

  let user;
  if (role === "worker") {
    const services = v.strList(b.services, { allowed: CATEGORY_KEYS, maxItems: 6, label: "Services" });
    if (!services.length) throw v.bad("Choose at least one type of work you do");
    if (!base.city && !base.pincode) throw v.bad("Add your city or PIN code so customers nearby can find you");
    const chargeAmount = v.num(b.chargeAmount, { min: 0, max: 1000000, label: "Charge" });
    user = await Worker.create({
      ...base,
      services,
      skills: v.strList(b.skills, { maxItems: 20, maxLen: 40, label: "Skills" }),
      experienceYears: v.num(b.experienceYears, { min: 0, max: 60, label: "Experience" }) || 0,
      languages: v.strList(b.languages, { maxItems: 8, maxLen: 20, label: "Languages" }),
      locationCoords: v.coords(b.latitude, b.longitude),
      charge: chargeAmount !== undefined
        ? { amount: chargeAmount, unit: v.oneOf(b.chargeUnit, ["hour", "day", "job"], { fallback: "day" }) }
        : undefined,
      availability: { status: "available" },
    });
  } else {
    user = await Employer.create({
      ...base,
      organization: v.str(b.organization, { max: 100, label: "Organisation" }),
    });
  }

  res.status(201).json({ token: signToken(user, role), role, user: serialize(role, user.toObject()) });
});

// ---------- Login ----------
async function login(req, res, forcedRole) {
  const b = req.body || {};
  const role = forcedRole || roleOf(b.role);
  let phone;
  try {
    phone = v.phone(b.phone);
  } catch {
    throw new v.HttpError(401, "Wrong mobile number or password");
  }
  const pw = typeof b.password === "string" ? b.password : "";
  const user = await modelFor(role).findOne({ phone }).select("+password");
  // Same message whether or not the account exists (no account enumeration).
  const ok = user && (await bcrypt.compare(pw, user.password || ""));
  if (!ok) throw new v.HttpError(401, "Wrong mobile number or password");
  if (user.isSuspended) throw new v.HttpError(403, "This account is suspended. Contact support.");
  if (role === "worker") {
    user.lastActiveAt = new Date();
    await user.save({ validateBeforeSave: false });
  }
  const obj = user.toObject();
  delete obj.password;
  res.json({ token: signToken(user, role), role, user: serialize(role, obj) });
}

router.post("/login", authLimiter, (req, res) => login(req, res));
// Legacy endpoints used by the first version of the frontend.
router.post("/worker/login", authLimiter, (req, res) => login(req, res, "worker"));
router.post("/employer/login", authLimiter, (req, res) => login(req, res, "customer"));

// ---------- Current user ----------
router.get("/me", requireAuth, async (req, res) => {
  const u = await modelFor(req.user.role).findById(req.user.id).lean();
  if (!u) throw new v.HttpError(404, "Account not found");
  res.json({ role: req.user.role, user: serialize(req.user.role, u) });
});

// ---------- Password reset with OTP ----------
// No SMS provider is connected (it would cost money). In development the OTP is
// printed in the backend console. In production, connect an SMS provider in sendOtp().
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

async function sendOtp(phone, otp) {
  if (!config.isProd) console.log(`[DEV] Password reset OTP for ${phone}: ${otp}`);
}

router.post("/request-otp", otpLimiter, async (req, res) => {
  const role = roleOf(req.body?.role);
  const phone = v.phone(req.body?.phone);
  const user = await modelFor(role).findOne({ phone });
  if (user) {
    const otp = String(crypto.randomInt(100000, 1000000));
    user.resetOtp = hash(otp);
    user.resetOtpExpire = new Date(Date.now() + 10 * 60 * 1000);
    user.resetOtpAttempts = 0;
    await user.save({ validateBeforeSave: false });
    await sendOtp(phone, otp);
  }
  // Same answer whether or not the number is registered.
  res.json({ message: "If this number is registered, an OTP has been sent." });
});

router.post("/reset-password", authLimiter, async (req, res) => {
  const b = req.body || {};
  const role = roleOf(b.role);
  const phone = v.phone(b.phone);
  const pw = password(b.password);
  const otp = v.str(b.otp, { required: true, max: 6, label: "OTP" });
  const user = await modelFor(role).findOne({ phone }).select("+resetOtp +resetOtpExpire +resetOtpAttempts +password");
  const invalid = () => new v.HttpError(400, "Wrong or expired OTP. Request a new one.");
  if (!user || !user.resetOtp || !user.resetOtpExpire || user.resetOtpExpire < new Date()) throw invalid();
  if ((user.resetOtpAttempts || 0) >= 5) {
    user.resetOtp = undefined;
    await user.save({ validateBeforeSave: false });
    throw new v.HttpError(429, "Too many wrong OTPs. Request a new one.");
  }
  if (hash(otp) !== user.resetOtp) {
    user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
    await user.save({ validateBeforeSave: false });
    throw invalid();
  }
  user.password = await bcrypt.hash(pw, 10);
  user.resetOtp = undefined;
  user.resetOtpExpire = undefined;
  user.resetOtpAttempts = 0;
  await user.save({ validateBeforeSave: false });
  res.json({ message: "Password changed. You can log in now." });
});

module.exports = router;
