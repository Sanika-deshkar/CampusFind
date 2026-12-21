import mongoose from "mongoose";
import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from "../utils/constants.js";

const itemSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ITEM_TYPES,
    required: [true, "Item type is required"]
  },
  category: {
    type: String,
    enum: {
      values: ITEM_CATEGORIES,
      message: `Category must be one of: ${ITEM_CATEGORIES.join(", ")}`
    },
    required: [true, "Category is required"],
    trim: true
  },
  title: {
    type: String,
    required: [true, "Title is required"],
    trim: true,
    maxlength: [120, "Title cannot exceed 120 characters"]
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1500, "Description cannot exceed 1500 characters"],
    default: ""
  },
  location: {
    type: String,
    required: [true, "Location is required"],
    trim: true,
    maxlength: [160, "Location cannot exceed 160 characters"]
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Item must have an owner"]
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ITEM_STATUSES,
    default: "open"
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes matching public board filtering/sorting and personal reports lookup.
itemSchema.index({ isPublic: 1, type: 1, status: 1, category: 1, createdAt: -1 });
itemSchema.index({ isPublic: 1, createdAt: -1 });
itemSchema.index({ owner: 1, createdAt: -1 });

// Update timestamp on save
itemSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("Item", itemSchema);
