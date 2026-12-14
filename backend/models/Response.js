// A worker's involvement in a work request.
//  invited    – customer asked this worker directly; worker must accept or decline
//  interested – worker responded to an open request; customer may confirm
//  accepted   – both sides agreed (contact details become visible to both)
//  declined   – worker said no to an invitation
//  not_selected – customer chose someone else / position filled / request cancelled
//  withdrawn  – worker pulled out
const mongoose = require("mongoose");

const RESPONSE_STATUSES = ["invited", "interested", "accepted", "declined", "not_selected", "withdrawn"];

const responseSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: "WorkRequest", required: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", required: true },
    initiatedBy: { type: String, enum: ["customer", "worker"], required: true },
    status: { type: String, enum: RESPONSE_STATUSES, required: true },
    note: { type: String, default: "", maxlength: 500 },
    quote: {
      amount: { type: Number, min: 0, max: 10000000 },
      unit: { type: String, enum: ["hour", "day", "job"], default: "job" },
    },
    decidedAt: Date,
    lastMessageAt: Date,
    legacyApplicationId: { type: mongoose.Schema.Types.ObjectId, index: true, sparse: true },
  },
  { timestamps: true }
);

responseSchema.index({ request: 1, worker: 1 }, { unique: true });
responseSchema.index({ worker: 1, status: 1, updatedAt: -1 });

module.exports = mongoose.model("Response", responseSchema);
module.exports.RESPONSE_STATUSES = RESPONSE_STATUSES;
