// Shapes documents for API output. Phone numbers and exact coordinates are
// never included in public output.

const id = (v) => (v && v._id ? String(v._id) : v ? String(v) : null);

function workerPublic(w) {
  if (!w) return null;
  return {
    id: id(w),
    name: w.name,
    profilePhotoUrl: w.profilePhotoUrl || "",
    services: w.services || [],
    skills: w.skills || [],
    experienceYears: w.experienceYears || 0,
    bio: w.bio || "",
    languages: w.languages || [],
    area: w.area || "",
    city: w.city || w.location || "",
    pincode: w.pincode || "",
    availability: {
      status: w.availability?.status || "available",
      days: w.availability?.days || [0, 1, 2, 3, 4, 5, 6],
      note: w.availability?.note || "",
    },
    charge: w.charge && w.charge.amount != null ? { amount: w.charge.amount, unit: w.charge.unit || "day" } : null,
    workPhotos: w.workPhotos || [],
    ratingAvg: w.ratingCount ? Math.round(w.ratingAvg * 10) / 10 : null,
    ratingCount: w.ratingCount || 0,
    completedJobs: w.completedJobs || 0,
    memberSince: w.createdAt,
  };
}

function workerPrivate(w) {
  if (!w) return null;
  return {
    ...workerPublic(w),
    phone: w.phone,
    travelRadiusKm: w.travelRadiusKm ?? 10,
    hasGps: Boolean(w.locationCoords && w.locationCoords.coordinates && w.locationCoords.coordinates.length === 2),
    isActive: w.isActive !== false,
    role: "worker",
  };
}

function customerPublic(c) {
  if (!c) return null;
  return {
    id: id(c),
    name: c.name,
    organization: c.organization || "",
    city: c.city || c.location || "",
    area: c.area || "",
    profilePhotoUrl: c.profilePhotoUrl || "",
    memberSince: c.createdAt,
  };
}

function customerPrivate(c) {
  if (!c) return null;
  return {
    ...customerPublic(c),
    phone: c.phone,
    email: c.email || "",
    pincode: c.pincode || "",
    isAdmin: Boolean(c.isAdmin),
    role: "customer",
  };
}

function requestOut(r, { includePrivate = false } = {}) {
  if (!r) return null;
  const out = {
    id: id(r),
    mode: r.mode,
    category: r.category,
    title: r.title,
    description: r.description,
    skills: r.skills || [],
    area: r.area || "",
    city: r.city || "",
    pincode: r.pincode || "",
    preferredDate: r.preferredDate || null,
    timeOfDay: r.timeOfDay || "",
    duration: r.duration || "",
    workersNeeded: r.workersNeeded || 1,
    budget: r.budget && r.budget.amount != null ? { amount: r.budget.amount, unit: r.budget.unit || "job" } : null,
    status: r.status,
    assignedCount: (r.assignedWorkers || []).length,
    workerDoneAt: r.workerDoneAt || null,
    startedAt: r.startedAt || null,
    completedAt: r.completedAt || null,
    cancelledAt: r.cancelledAt || null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    customer: r.customer && r.customer.name ? customerPublic(r.customer) : id(r.customer),
  };
  if (includePrivate) {
    out.contactPreference = r.contactPreference;
    out.cancelReason = r.cancelReason || "";
    out.hasGps = Boolean(r.coords && r.coords.coordinates);
  }
  return out;
}

function responseOut(x) {
  if (!x) return null;
  return {
    id: id(x),
    request: x.request && x.request.title ? requestOut(x.request) : id(x.request),
    worker: x.worker && x.worker.name ? workerPublic(x.worker) : id(x.worker),
    initiatedBy: x.initiatedBy,
    status: x.status,
    note: x.note || "",
    quote: x.quote && x.quote.amount != null ? { amount: x.quote.amount, unit: x.quote.unit || "job" } : null,
    decidedAt: x.decidedAt || null,
    lastMessageAt: x.lastMessageAt || null,
    createdAt: x.createdAt,
    updatedAt: x.updatedAt,
  };
}

module.exports = { workerPublic, workerPrivate, customerPublic, customerPrivate, requestOut, responseOut, id };
