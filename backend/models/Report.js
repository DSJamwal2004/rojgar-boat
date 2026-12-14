const mongoose = require("mongoose");

const REPORT_REASONS = ["fake_profile", "scam", "harassment", "no_show", "payment_issue", "unsafe", "inappropriate", "other"];

const reportSchema = new mongoose.Schema(
  {
    reporterRole: { type: String, enum: ["worker", "customer"], required: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, required: true },
    targetType: { type: String, enum: ["worker", "customer", "request"], required: true },
    target: { type: mongoose.Schema.Types.ObjectId, required: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: "WorkRequest" },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, default: "", maxlength: 1000 },
    isDispute: { type: Boolean, default: false },
    status: { type: String, enum: ["open", "reviewing", "resolved", "dismissed"], default: "open" },
    adminNote: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Report", reportSchema);
module.exports.REPORT_REASONS = REPORT_REASONS;
