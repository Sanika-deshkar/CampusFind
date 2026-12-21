import mongoose from "mongoose";
import { CLAIM_STATUSES } from "../utils/constants.js";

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
    enum: CLAIM_STATUSES,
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
// Query indexes for student claim history and admin claim review queues.
claimSchema.index({ claimer: 1, createdAt: -1 });
claimSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Claim", claimSchema);
