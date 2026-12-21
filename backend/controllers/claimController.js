import mongoose from "mongoose";
import Claim from "../models/Claim.js";
import Item from "../models/Item.js";
import AppError from "../utils/AppError.js";
import { CLAIM_STATUSES } from "../utils/constants.js";
import { runWithOptionalTransaction } from "../utils/transaction.js";

const MAX_CLAIMS_LIMIT = 100;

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
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    // Only share the reviewing admin's contact info on approved claims (for pickup coordination).
    const formattedClaims = claims.map((claim) => {
      const obj = claim.toObject();
      if (obj.status !== "approved") {
        obj.reviewedBy = null;
      }
      return obj;
    });

    res.json({ claims: formattedClaims });
  } catch (err) {
    next(err);
  }
};

const getAllClaims = async (req, res, next) => {
  try {
    const filter = {};
    if (typeof req.query.status === "string" && CLAIM_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const total = await Claim.countDocuments(filter);
    let query = Claim.find(filter)
      .populate("item")
      .populate("claimer", "name email role")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_CLAIMS_LIMIT)
        : MAX_CLAIMS_LIMIT;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const parsedPage = Number.parseInt(req.query.page, 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, totalPages) : 1;

    query = query.skip((page - 1) * limit).limit(limit);
    const claims = await query;

    if (hasPagination) {
      return res.json({ claims, pagination: { page, limit, total, totalPages } });
    }
    return res.json({ claims, pagination: { page, limit, total, totalPages } });
  } catch (err) {
    next(err);
  }
};

const decideClaim = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body || {};
    if (!["approved", "rejected"].includes(status)) {
      return next(new AppError("Status must be approved or rejected", 400));
    }
    if (adminNote !== undefined && typeof adminNote !== "string") {
      return next(new AppError("Admin note must be a string", 400));
    }
    const cleanNote = typeof adminNote === "string" ? adminNote.trim() : "";
    if (cleanNote.length > 500) {
      return next(new AppError("Admin note cannot exceed 500 characters", 400));
    }

    const reviewedAt = new Date();
    const { result } = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const claim = await Claim.findOneAndUpdate(
        { _id: req.params.id, status: "pending" },
        { status, adminNote: cleanNote, reviewedBy: req.user.userId, reviewedAt },
        { new: true, runValidators: true, ...opts }
      );
      if (!claim) {
        const existingClaim = await Claim.findById(req.params.id, null, opts).select("_id");
        if (!existingClaim) throw new AppError("Claim not found", 404);
        throw new AppError("Only pending claims can be decided", 409);
      }

      let autoRejectedCount = 0;

      if (status === "approved") {
        let resolvedItem = null;
        try {
          resolvedItem = await Item.findOneAndUpdate(
            { _id: claim.item, status: "open" },
            { status: "resolved", updatedAt: Date.now() },
            { new: true, ...opts }
          );
          if (!resolvedItem) {
            throw new AppError("Item is no longer open", 409);
          }

          const rejectedOthers = await Claim.updateMany(
            { item: claim.item, _id: { $ne: claim._id }, status: "pending" },
            {
              status: "rejected",
              adminNote: "Another claim for this item was approved.",
              reviewedBy: req.user.userId,
              reviewedAt
            },
            opts
          );
          autoRejectedCount = rejectedOthers.modifiedCount || 0;
        } catch (err) {
          // On standalone MongoDB (no session), roll back both claim AND item status.
          if (!session) {
            await Claim.findOneAndUpdate(
              { _id: claim._id, status: "approved" },
              { status: "pending", adminNote: "", reviewedBy: null, reviewedAt: null }
            );
            if (resolvedItem) {
              await Item.findOneAndUpdate(
                { _id: resolvedItem._id, status: "resolved" },
                { status: "open", updatedAt: Date.now() }
              );
            }
          }
          throw err;
        }
      }

      return { claimId: claim._id, autoRejectedCount };
    });

    const populatedClaim = await Claim.findById(result.claimId)
      .populate("item")
      .populate("claimer", "name email role")
      .populate("reviewedBy", "name email");

    res.json({ claim: populatedClaim, autoRejectedCount: result.autoRejectedCount });
  } catch (err) {
    next(err);
  }
};

export { createClaim, getMyClaims, getAllClaims, decideClaim };
