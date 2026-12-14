// Small, dependency-free validation helpers. Every value from a request is
// coerced to the expected primitive, which also blocks NoSQL operator injection
// (an object like {"$gt": ""} can never reach a query as-is).
const mongoose = require("mongoose");

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const bad = (message, details) => new HttpError(400, message, details);

function str(value, { max = 200, required = false, label = "Field" } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw bad(`${label} is required`);
    return "";
  }
  if (typeof value !== "string" && typeof value !== "number") throw bad(`${label} must be text`);
  const s = String(value).trim();
  if (required && !s) throw bad(`${label} is required`);
  if (s.length > max) throw bad(`${label} is too long (max ${max} characters)`);
  return s;
}

function num(value, { min = -Infinity, max = Infinity, label = "Number", required = false, integer = false } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw bad(`${label} is required`);
    return undefined;
  }
  const n = Number(value);
  if (!Number.isFinite(n)) throw bad(`${label} must be a number`);
  if (integer && !Number.isInteger(n)) throw bad(`${label} must be a whole number`);
  if (n < min || n > max) throw bad(`${label} must be between ${min} and ${max}`);
  return n;
}

function oneOf(value, allowed, { label = "Value", required = false, fallback } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw bad(`${label} is required`);
    return fallback;
  }
  const s = String(value);
  if (!allowed.includes(s)) throw bad(`${label} is not valid`);
  return s;
}

function strList(value, { maxItems = 20, maxLen = 40, allowed, label = "List" } = {}) {
  if (value === undefined || value === null || value === "") return [];
  const arr = Array.isArray(value) ? value : String(value).split(",");
  const out = [];
  for (const v of arr) {
    if (typeof v !== "string" && typeof v !== "number") continue;
    const s = String(v).trim();
    if (!s) continue;
    if (s.length > maxLen) throw bad(`${label}: "${s.slice(0, 20)}…" is too long`);
    if (allowed && !allowed.includes(s)) throw bad(`${label}: "${s}" is not valid`);
    if (!out.includes(s)) out.push(s);
  }
  if (out.length > maxItems) throw bad(`${label}: at most ${maxItems} items`);
  return out;
}

// Indian mobile numbers: accept "+91 98765 43210", "09876543210", "9876543210".
function phone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2)
    : digits.length === 11 && digits.startsWith("0") ? digits.slice(1)
    : digits;
  if (!/^[6-9]\d{9}$/.test(local)) throw bad("Enter a valid 10-digit mobile number");
  return local;
}

function pincode(value) {
  if (value === undefined || value === null || value === "") return "";
  const s = String(value).replace(/\s/g, "");
  if (!/^[1-9]\d{5}$/.test(s)) throw bad("PIN code must be 6 digits");
  return s;
}

function objectId(value, label = "id") {
  if (typeof value !== "string" || !mongoose.isValidObjectId(value)) throw new HttpError(404, `${label} not found`);
  return value;
}

function coords(lat, lng) {
  if (lat === undefined || lng === undefined || lat === null || lng === null || lat === "" || lng === "") return undefined;
  const la = Number(lat);
  const lo = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
    throw bad("Invalid location coordinates");
  }
  return { type: "Point", coordinates: [lo, la] };
}

function dateOrUndefined(value, label = "Date") {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw bad(`${label} is not valid`);
  return d;
}

module.exports = { HttpError, bad, str, num, oneOf, strList, phone, pincode, objectId, coords, dateOrUndefined };
