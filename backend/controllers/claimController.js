import Claim from "../models/Claim.js";
import Item from "../models/Item.js";
import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

const createClaim = async (req, res, next) => {
  try {
    const { itemId, message } = req.body || {};
    if (!mongoose.isValidObjectId(itemId) || typeof message !== "string" || !message.trim()) {
      return next(new AppError("A valid itemId and claim message are required", 400));
    }
    if (message.trim().length > 1000) {
      return next(new AppError("Claim message cannot exceed 1000 characters", 400));
    }

    const item = await Item.findById(itemId);
    if (!item || !item.isPublic) return next(new AppError("Item not found", 404));
    if (item.type !== "found" || item.status !== "open") {
      return next(new AppError("This item is not accepting claims", 409));
    }
    if (item.owner.toString() === req.user.userId) {
      return next(new AppError("You cannot claim your own item", 403));
    }

    const claim = await Claim.create({
      item: item._id,
      claimer: req.user.userId,
      message: message.trim()
    });
    res.status(201).json({ claim });
  } catch (err) {
    if (err.code === 11000) {
      return next(new AppError("You have already claimed this item", 409));
    }
    next(err);
  }
};

const getMyClaims = async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimer: req.user.userId })
      .populate("item")
      .sort({ createdAt: -1 });
    res.json({ claims });
  } catch (err) {
    next(err);
  }
};

const getAllClaims = async (req, res, next) => {
  try {
    const claims = await Claim.find()
      .populate("item")
      .populate("claimer", "email role")
      .sort({ createdAt: -1 });
    res.json({ claims });
  } catch (err) {
    next(err);
  }
};

const decideClaim = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!["approved", "rejected"].includes(status)) {
      return next(new AppError("Status must be approved or rejected", 400));
    }

    const claim = await Claim.findOneAndUpdate(
      { _id: req.params.id, status: "pending" },
      { status },
      { new: true, runValidators: true }
    );
    if (!claim) {
      const existingClaim = await Claim.findById(req.params.id).select("_id");
      if (!existingClaim) return next(new AppError("Claim not found", 404));
      return next(new AppError("Only pending claims can be decided", 409));
    }

    if (status === "approved") {
      try {
        const item = await Item.findOneAndUpdate(
          { _id: claim.item, status: "open" },
          { status: "resolved" },
          { new: true }
        );
        if (!item) {
          await Claim.findOneAndUpdate({ _id: claim._id, status: "approved" }, { status: "pending" });
          return next(new AppError("Item is no longer open", 409));
        }
      } catch (err) {
        await Claim.findOneAndUpdate({ _id: claim._id, status: "approved" }, { status: "pending" });
        throw err;
      }
    }

    res.json({ claim });
  } catch (err) {
    next(err);
  }
};

export { createClaim, getMyClaims, getAllClaims, decideClaim };
