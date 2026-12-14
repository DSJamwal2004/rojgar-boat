const mongoose = require("mongoose");

// GeoJSON point. Optional everywhere: never store fake coordinates.
const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: {
      type: [Number], // [lng, lat]
      validate: {
        validator: (v) =>
          Array.isArray(v) &&
          v.length === 2 &&
          v[0] >= -180 && v[0] <= 180 &&
          v[1] >= -90 && v[1] <= 90,
        message: "Invalid coordinates",
      },
    },
  },
  { _id: false }
);

// Human-readable place. Only area/city/pincode are ever shown publicly.
const placeFields = {
  area: { type: String, trim: true, default: "", maxlength: 80 },
  city: { type: String, trim: true, default: "", maxlength: 60 },
  pincode: { type: String, trim: true, default: "", match: [/^$|^[1-9]\d{5}$/, "PIN code must be 6 digits"] },
};

module.exports = { pointSchema, placeFields };
