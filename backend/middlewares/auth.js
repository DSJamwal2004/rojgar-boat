const jwt = require("jsonwebtoken");
const { config } = require("../config/env");
const Worker = require("../models/Worker");
const Employer = require("../models/Employer");

// Legacy tokens used role "employer"; the product calls them customers.
const normaliseRole = (r) => (r === "employer" ? "customer" : r);

function signToken(user, role) {
  return jwt.sign({ id: String(user._id), role, admin: Boolean(user.isAdmin) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

async function resolve(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return { error: "Please log in to continue" };
  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch {
    return { error: "Your session has expired. Please log in again." };
  }
  const role = normaliseRole(decoded.role);
  const Model = role === "worker" ? Worker : role === "customer" ? Employer : null;
  if (!Model) return { error: "Invalid session" };
  const user = await Model.findById(decoded.id).select("_id name isSuspended isAdmin").lean();
  if (!user) return { error: "Account not found. Please log in again." };
  if (user.isSuspended) return { error: "This account is suspended. Contact support.", status: 403 };
  return { user: { id: String(user._id), role, name: user.name, admin: role === "customer" && Boolean(user.isAdmin) } };
}

async function requireAuth(req, res, next) {
  const r = await resolve(req);
  if (r.error) return res.status(r.status || 401).json({ error: r.error });
  req.user = r.user;
  next();
}

async function optionalAuth(req, res, next) {
  if (req.headers.authorization) {
    const r = await resolve(req);
    if (r.user) req.user = r.user;
  }
  next();
}

const requireRole = (role) => (req, res, next) => {
  if (!req.user || req.user.role !== role) {
    return res.status(403).json({ error: role === "worker" ? "Only workers can do this." : "Only customers can do this." });
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.admin) return res.status(403).json({ error: "Admins only." });
  next();
};

module.exports = { signToken, requireAuth, optionalAuth, requireRole, requireAdmin, normaliseRole };
