const mongoose = require("mongoose");
const { pointSchema, placeFields } = require("./shared");
const { CATEGORY_KEYS } = require("../data/categories");

const REQUEST_STATUSES = ["open", "assigned", "in_progress", "completed", "cancelled", "disputed"];

const workRequestSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Employer", required: true },
    // direct = sent to chosen worker(s) only; open = also listed for matching workers to respond
    mode: { type: String, enum: ["direct", "open"], default: "open" },

    category: { type: String, enum: CATEGORY_KEYS, required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", maxlength: 1500 },
    skills: { type: [String], default: [] },

    ...placeFields,
    coords: { type: pointSchema, default: undefined },

    preferredDate: { type: Date },
    timeOfDay: { type: String, enum: ["", "morning", "afternoon", "evening", "flexible"], default: "" },
    duration: { type: String, default: "", maxlength: 60 },
    workersNeeded: { type: Number, default: 1, min: 1, max: 50 },
    budget: {
      amount: { type: Number, min: 0, max: 10000000 },
      unit: { type: String, enum: ["hour", "day", "job"], default: "job" },
    },
    contactPreference: { type: String, enum: ["in_app", "call_after_accept"], default: "call_after_accept" },

    status: { type: String, enum: REQUEST_STATUSES, default: "open" },
    assignedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: "Worker" }],
    workerDoneAt: { type: Date },
    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    cancelReason: { type: String, default: "", maxlength: 300 },

    legacyJobId: { type: mongoose.Schema.Types.ObjectId, index: true, sparse: true },
  },
  { timestamps: true }
);

workRequestSchema.index({ customer: 1, status: 1, createdAt: -1 });
workRequestSchema.index({ category: 1, status: 1, city: 1 });
workRequestSchema.index({ coords: "2dsphere" }, { sparse: true });

module.exports = mongoose.model("WorkRequest", workRequestSchema);
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
