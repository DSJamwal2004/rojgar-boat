const mongoose = require("mongoose");
const { pointSchema, placeFields } = require("./shared");
const { CATEGORY_KEYS } = require("../data/categories");

const workerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    phone: { type: String, required: true, unique: true, trim: true },

    password: { type: String, required: true, minlength: 6, select: false },
    resetOtp: { type: String, select: false },
    resetOtpExpire: { type: Date, select: false },
    resetOtpAttempts: { type: Number, default: 0, select: false },

    // What they do
    services: { type: [{ type: String, enum: CATEGORY_KEYS }], default: [] },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0, min: 0, max: 60 },
    bio: { type: String, default: "", maxlength: 500 },
    languages: { type: [String], default: [] },

    // Where
    location: { type: String, default: "" }, // legacy free-text location
    ...placeFields,
    locationCoords: { type: pointSchema, default: undefined },
    travelRadiusKm: { type: Number, default: 10, min: 1, max: 100 },

    // When
    availability: {
      status: { type: String, enum: ["available", "busy", "away"], default: "available" },
      days: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] }, // 0 = Sunday
      note: { type: String, default: "", maxlength: 120 },
    },

    // Expected charges (indicative only, agreed directly between the two parties)
    charge: {
      amount: { type: Number, min: 0, max: 1000000 },
      unit: { type: String, enum: ["hour", "day", "job"], default: "day" },
    },

    profilePhotoUrl: { type: String, default: "" },
    workPhotos: { type: [String], default: [] },

    // Derived from real reviews only (see services/reviews.js)
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    completedJobs: { type: Number, default: 0 },

    // Legacy fields from the first version (kept so old documents still load)
    age: Number,
    gender: String,
    rating: Number,
    notifications: { type: Array, select: false },

    isActive: { type: Boolean, default: true },
    isSuspended: { type: Boolean, default: false },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

workerSchema.index({ services: 1 });
workerSchema.index({ city: 1 });
workerSchema.index({ pincode: 1 });
workerSchema.index({ locationCoords: "2dsphere" }, { sparse: true });

module.exports = mongoose.model("Worker", workerSchema);
