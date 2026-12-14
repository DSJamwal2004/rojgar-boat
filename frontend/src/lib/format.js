import { CAT } from "./categories";

export const rupees = (n) => (n === null || n === undefined ? "" : "₹" + Number(n).toLocaleString("en-IN"));

export function money(obj, t) {
  if (!obj || obj.amount === undefined || obj.amount === null) return "";
  const unit = obj.unit === "hour" ? t("c.perhour") : obj.unit === "day" ? t("c.perday") : t("c.perjob");
  return `${rupees(obj.amount)}${unit}`;
}

export function timeAgo(iso) {
  if (!iso) return "";
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function niceDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const that = new Date(d);
  that.setHours(0, 0, 0, 0);
  const diff = Math.round((that - today) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export const place = (o) => [o?.area, o?.city].filter(Boolean).join(", ") || o?.pincode || "";

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Turns machine-readable match reasons into short, friendly text.
export function reasonText(r) {
  switch (r.code) {
    case "offers_service": return `Does ${CAT[r.category]?.name.toLowerCase() || "this"} work`;
    case "distance": return `About ${r.km} km from you`;
    case "approx_distance": return `Roughly ${r.km} km away (same region)`;
    case "same_pincode": return "Same PIN code";
    case "same_area": return "Same area";
    case "near_pincode": return "Nearby PIN code";
    case "same_city": return "Same city";
    case "available_now": return "Available now";
    case "available_on_day": return "Usually works on that day";
    case "not_usual_day": return "Doesn't usually work that day";
    case "busy_now": return "Busy at the moment";
    case "away": return "Not taking work now";
    case "skills": return `Skills: ${r.skills.join(", ")}`;
    case "within_budget": return "Charges fit your budget";
    case "near_budget": return "Charges close to your budget";
    case "above_budget": return "Charges above your budget";
    case "experience": return `${r.years} year${r.years > 1 ? "s" : ""} experience`;
    case "reviews": return `${r.avg}★ from ${r.count} review${r.count > 1 ? "s" : ""}`;
    case "new_worker": return "New — no reviews yet (not penalised)";
    case "newcomer_boost": return "New on ROJGAR Boat — given a fair chance";
    case "fits_your_days": return "On a day you usually work";
    case "fresh": return "Posted recently";
    default: return "";
  }
}
