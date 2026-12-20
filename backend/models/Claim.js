import mongoose from "mongoose";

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
    required: [true, "Claim message is required"],
    maxlength: [1000, "Claim message cannot exceed 1000 characters"]
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending"
  },
  adminNote: {
    type: String,
    trim: true,
    maxlength: [500, "Admin note cannot exceed 500 characters"],
    default: ""
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Prevent duplicate claims from the same user for the same item.
claimSchema.index({ item: 1, claimer: 1 }, { unique: true });

export default mongoose.model("Claim", claimSchema);
