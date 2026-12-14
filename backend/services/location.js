const { findCity } = require("../data/cities");

const toRad = (d) => (d * Math.PI) / 180;

function haversineKm([lng1, lat1], [lng2, lat2]) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Best-known point for a place: exact GPS if present, else the city centre (approximate).
function pointFor(place = {}) {
  const c = place.coords || place.locationCoords;
  if (c && Array.isArray(c.coordinates) && c.coordinates.length === 2) {
    return { coordinates: c.coordinates, approx: false };
  }
  const city = findCity(place.city);
  if (city) return { coordinates: [city.lng, city.lat], approx: true };
  return null;
}

const norm = (s) => String(s || "").trim().toLowerCase();

// Describe how close two places are, using the most reliable signal available.
function proximity(a = {}, b = {}) {
  const pa = pointFor(a);
  const pb = pointFor(b);
  let distanceKm = null;
  let approx = true;
  if (pa && pb) {
    distanceKm = haversineKm(pa.coordinates, pb.coordinates);
    approx = pa.approx || pb.approx;
  }
  const samePincode = Boolean(a.pincode && b.pincode && a.pincode === b.pincode);
  const nearPincode = Boolean(a.pincode && b.pincode && a.pincode.slice(0, 3) === b.pincode.slice(0, 3));
  const sameCity = Boolean(a.city && b.city && (norm(a.city) === norm(b.city) || (findCity(a.city) && findCity(a.city) === findCity(b.city))));
  const sameArea = Boolean(sameCity && a.area && b.area && norm(a.area) === norm(b.area));
  return { distanceKm, approx, samePincode, nearPincode, sameCity, sameArea };
}

// Public distances are rounded to avoid revealing exact positions.
function publicDistance(km) {
  if (km === null || km === undefined) return null;
  if (km < 1) return 0.5;
  return Math.round(km * 2) / 2;
}

module.exports = { haversineKm, pointFor, proximity, publicDistance };
