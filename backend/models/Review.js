const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: "WorkRequest", required: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Employer", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 500 },
    isHidden: { type: Boolean, default: false }, // moderation
  },
  { timestamps: true }
);

reviewSchema.index({ request: 1, worker: 1 }, { unique: true });
reviewSchema.index({ worker: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
