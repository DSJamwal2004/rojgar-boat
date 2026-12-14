const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    response: { type: mongoose.Schema.Types.ObjectId, ref: "Response", required: true },
    senderRole: { type: String, enum: ["worker", "customer"], required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    readAt: Date,
  },
  { timestamps: true }
);

messageSchema.index({ response: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
