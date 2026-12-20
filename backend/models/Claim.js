const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema({
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Item",
    required: [true, "Claim must belong to an item"]
  },
  claimer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Claim must have a claimer"]
  },
  message: {
    type: String,
    trim: true,
    default: ""
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending"
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// One pending claim per user per item (duplicate prevention)
claimSchema.index({ item: 1, claimer: 1 }, { unique: true });

module.exports = mongoose.model("Claim", claimSchema);