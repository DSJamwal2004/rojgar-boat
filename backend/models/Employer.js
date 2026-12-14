// "Employer" is the original collection name. In the product these users are
// **customers**: anyone (household, shop, contractor) who needs work done.
const mongoose = require("mongoose");
const { placeFields } = require("./shared");

const employerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    phone: { type: String, required: true, unique: true, trim: true },

    password: { type: String, required: true, minlength: 6, select: false },
    resetOtp: { type: String, select: false },
    resetOtpExpire: { type: Date, select: false },
    resetOtpAttempts: { type: Number, default: 0, select: false },

    email: { type: String, default: "", maxlength: 120 },
    organization: { type: String, default: "", maxlength: 100 },
    location: { type: String, default: "" }, // legacy free text
    ...placeFields,
    profilePhotoUrl: { type: String, default: "" },

    notifications: { type: Array, select: false }, // legacy embedded notifications

    isAdmin: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Employer", employerSchema);
