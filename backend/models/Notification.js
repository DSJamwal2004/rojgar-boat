const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userRole: { type: String, enum: ["worker", "customer"], required: true },
    user: { type: mongoose.Schema.Types.ObjectId, required: true },
    type: { type: String, default: "info" },
    message: { type: String, required: true, maxlength: 300 },
    link: { type: String, default: "" },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userRole: 1, user: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
