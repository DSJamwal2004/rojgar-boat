const { rateLimit } = require("express-rate-limit");
const { config } = require("../config/env");
const { HttpError } = require("../services/validate");

const make = (windowMs, limit, message) =>
  config.rateLimitEnabled
    ? rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, message: { error: message } })
    : (req, res, next) => next();

const authLimiter = make(15 * 60 * 1000, 30, "Too many attempts. Please wait 15 minutes and try again.");
const otpLimiter = make(60 * 60 * 1000, 6, "Too many OTP requests. Please try again in an hour.");
const writeLimiter = make(60 * 1000, 60, "You're doing that too fast. Please slow down.");
const apiLimiter = make(60 * 1000, 300, "Too many requests. Please slow down.");

// Remove keys that start with "$" or contain "." from JSON bodies (NoSQL injection hardening).
function sanitizeBody(req, res, next) {
  const clean = (v, depth = 0) => {
    if (depth > 6 || v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map((x) => clean(x, depth + 1));
    const out = {};
    for (const [k, val] of Object.entries(v)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      out[k] = clean(val, depth + 1);
    }
    return out;
  };
  if (req.body && typeof req.body === "object") req.body = clean(req.body);
  next();
}

function notFound(req, res) {
  res.status(404).json({ error: "Not found" });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) });
  }
  if (err && err.name === "ValidationError") {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ error: first ? first.message : "Invalid data" });
  }
  if (err && err.name === "CastError") return res.status(404).json({ error: "Not found" });
  if (err && err.code === 11000) return res.status(409).json({ error: "This already exists." });
  if (err && err.type === "entity.too.large") return res.status(413).json({ error: "Request is too large" });
  if (err && err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  if (err && err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Photo is too large (max 3 MB)" });
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
}

module.exports = { authLimiter, otpLimiter, writeLimiter, apiLimiter, sanitizeBody, notFound, errorHandler };
