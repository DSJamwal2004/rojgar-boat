const Notification = require("../models/Notification");

const KEEP_PER_USER = 100;

async function notify(userRole, user, message, { type = "info", link = "" } = {}) {
  if (!user) return;
  try {
    await Notification.create({ userRole, user, message: String(message).slice(0, 300), type, link });
    // Keep the collection bounded per user.
    const extra = await Notification.find({ userRole, user })
      .sort({ createdAt: -1 })
      .skip(KEEP_PER_USER)
      .select("_id")
      .lean();
    if (extra.length) await Notification.deleteMany({ _id: { $in: extra.map((e) => e._id) } });
  } catch (err) {
    // Notifications must never break the main action.
    console.error("notify failed:", err.message);
  }
}

module.exports = { notify };
