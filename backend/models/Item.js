import mongoose from "mongoose";

const itemSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["lost", "found"],
    required: [true, "Item type is required"]
  },
  category: {
    type: String,
    required: [true, "Category is required"],
    trim: true
  },
  title: {
    type: String,
    required: [true, "Title is required"],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  location: {
    type: String,
    required: [true, "Location is required"]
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
    enum: ["open", "resolved"],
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

// Update timestamp on update
itemSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("Item", itemSchema);
