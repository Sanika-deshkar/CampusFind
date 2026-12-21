import Item from "../models/Item.js";
import Claim from "../models/Claim.js";
import AppError from "../utils/AppError.js";
import { isOptionalString, isString } from "../middleware/validation.js";
import { runWithOptionalTransaction } from "../utils/transaction.js";
import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from "../utils/constants.js";

const editableFields = ["type", "category", "title", "description", "location"];
const DEFAULT_PAGE_LIMIT = 20;
const MAX_PAGE_LIMIT = 50;

const isOwnerOrAdmin = (item, user) =>
  Boolean(user && (user.role === "admin" || item.owner.toString() === user.userId));

// Escape regex special characters so user search input is treated as plain text.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateItemPayload = (payload, { partial = false } = {}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError("Request body must be a JSON object", 400);
  }
  const { type, category, title, description, location } = payload;

  if (!partial || Object.hasOwn(payload, "type")) {
    if (!isString(type) || !ITEM_TYPES.includes(type)) {
      throw new AppError("Type must be lost or found", 400);
    }
  }
  if (!partial || Object.hasOwn(payload, "category")) {
    if (!isString(category) || !ITEM_CATEGORIES.includes(category.trim())) {
      throw new AppError(`Category must be one of: ${ITEM_CATEGORIES.join(", ")}`, 400);
    }
  }
  if (!partial || Object.hasOwn(payload, "title")) {
    if (!isString(title) || !title.trim()) {
      throw new AppError("Title must be a non-empty string", 400);
    }
  }
  if (!partial || Object.hasOwn(payload, "location")) {
    if (!isString(location) || !location.trim()) {
      throw new AppError("Location must be a non-empty string", 400);
    }
  }
  if (Object.hasOwn(payload, "description") && !isOptionalString(description)) {
    throw new AppError("Description must be a string", 400);
  }
};

const listItems = async (req, res, next) => {
  try {
    const filter = { isPublic: true };
    if (ITEM_TYPES.includes(req.query.type)) filter.type = req.query.type;
    if (typeof req.query.category === "string" && ITEM_CATEGORIES.includes(req.query.category.trim())) {
      filter.category = req.query.category.trim();
    } else if (typeof req.query.category === "string" && req.query.category.trim()) {
      return res.json({ items: [], pagination: { page: 1, limit: DEFAULT_PAGE_LIMIT, total: 0, totalPages: 1 } });
    }
    if (ITEM_STATUSES.includes(req.query.status)) filter.status = req.query.status;

    if (typeof req.query.q === "string" && req.query.q.trim()) {
      const searchPattern = new RegExp(escapeRegex(req.query.q.trim().slice(0, 100)), "i");
      filter.$or = [
        { title: searchPattern },
        { description: searchPattern },
        { location: searchPattern },
        { category: searchPattern }
      ];
    }

    const total = await Item.countDocuments(filter);
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_PAGE_LIMIT)
        : req.query.page !== undefined
          ? 9
          : MAX_PAGE_LIMIT;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const parsedPage = Number.parseInt(req.query.page, 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, totalPages) : 1;

    const items = await Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ items, pagination: { page, limit, total, totalPages } });
  } catch (err) {
    next(err);
  }
};

const getStats = async (_req, res, next) => {
  try {
    const [openLost, openFound, resolved, total] = await Promise.all([
      Item.countDocuments({ isPublic: true, type: "lost", status: "open" }),
      Item.countDocuments({ isPublic: true, type: "found", status: "open" }),
      Item.countDocuments({ isPublic: true, status: "resolved" }),
      Item.countDocuments({ isPublic: true })
    ]);
    res.json({ stats: { total, openLost, openFound, resolved } });
  } catch (err) {
    next(err);
  }
};

const getMyItems = async (req, res, next) => {
  try {
    const items = await Item.find({ owner: req.user.userId }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) {
    next(err);
  }
};

const getItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item || (!item.isPublic && !isOwnerOrAdmin(item, req.user))) {
      return next(new AppError("Item not found", 404));
    }

    let myClaim = null;
    if (req.user) {
      myClaim = await Claim.findOne({ item: item._id, claimer: req.user.userId })
        .select("_id status message createdAt");
    }

    res.json({ item, myClaim });
  } catch (err) {
    next(err);
  }
};

const createItem = async (req, res, next) => {
  try {
    validateItemPayload(req.body);
    const item = await Item.create({
      type: req.body.type,
      category: req.body.category.trim(),
      title: req.body.title.trim(),
      description: typeof req.body.description === "string" ? req.body.description.trim() : "",
      location: req.body.location.trim(),
      owner: req.user.userId
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return next(new AppError("Item not found", 404));
    if (!isOwnerOrAdmin(item, req.user)) {
      return next(new AppError("You can only update your own items", 403));
    }

    const updates = req.body;
    validateItemPayload(updates, { partial: true });

    // Prevent changing a found item with existing claims into a lost report.
    if (Object.hasOwn(updates, "type") && updates.type !== item.type) {
      const existingClaim = await Claim.exists({ item: item._id });
      if (existingClaim) {
        return next(new AppError("Cannot change item type after claims have been submitted", 409));
      }
    }

    for (const field of editableFields) {
      if (Object.hasOwn(updates, field)) {
        item[field] = typeof updates[field] === "string" ? updates[field].trim() : updates[field];
      }
    }
    await item.save();
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

const deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return next(new AppError("Item not found", 404));
    if (!isOwnerOrAdmin(item, req.user)) {
      return next(new AppError("You can only delete your own items", 403));
    }

    await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      // Delete the item first so a transient failure never wipes claims on a surviving item.
      const deleted = await Item.deleteOne({ _id: item._id }, opts);
      if (deleted.deletedCount === 0) {
        throw new AppError("Item not found", 404);
      }
      await Claim.deleteMany({ item: item._id }, opts);
    });

    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    if (!ITEM_STATUSES.includes(req.body?.status)) {
      return next(new AppError("Status must be open or resolved", 400));
    }
    const item = await Item.findById(req.params.id);
    if (!item) return next(new AppError("Item not found", 404));

    if (req.body.status === "open" && item.status === "resolved") {
      const approvedClaim = await Claim.exists({ item: item._id, status: "approved" });
      if (approvedClaim) {
        return next(new AppError("Cannot reopen an item with an approved claim", 409));
      }
    }

    item.status = req.body.status;
    await item.save();
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

export { listItems, getStats, getMyItems, getItem, createItem, updateItem, deleteItem, updateStatus };
