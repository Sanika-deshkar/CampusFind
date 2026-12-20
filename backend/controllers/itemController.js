import Item from "../models/Item.js";
import Claim from "../models/Claim.js";
import AppError from "../utils/AppError.js";

const editableFields = ["type", "category", "title", "description", "location"];

const isOwnerOrAdmin = (item, user) =>
  Boolean(user && (user.role === "admin" || item.owner.toString() === user.userId));

// Escape regex special characters so user search input is treated as plain text.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const listItems = async (req, res, next) => {
  try {
    const filter = { isPublic: true };
    if (["lost", "found"].includes(req.query.type)) filter.type = req.query.type;
    if (typeof req.query.category === "string" && req.query.category.trim()) {
      filter.category = req.query.category.trim();
    }
    if (["open", "resolved"].includes(req.query.status)) filter.status = req.query.status;

    if (typeof req.query.q === "string" && req.query.q.trim()) {
      const searchPattern = new RegExp(escapeRegex(req.query.q.trim()), "i");
      filter.$or = [
        { title: searchPattern },
        { description: searchPattern },
        { location: searchPattern },
        { category: searchPattern }
      ];
    }

    const total = await Item.countDocuments(filter);

    // Optional pagination: only slice results when page or limit is provided.
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    let itemsQuery = Item.find(filter).sort({ createdAt: -1 });
    let pagination = { page: 1, limit: total || 1, total, totalPages: 1 };

    if (hasPagination) {
      const parsedLimit = Number.parseInt(req.query.limit, 10);
      const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 9;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const parsedPage = Number.parseInt(req.query.page, 10);
      const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, totalPages) : 1;

      itemsQuery = itemsQuery.skip((page - 1) * limit).limit(limit);
      pagination = { page, limit, total, totalPages };
    }

    const items = await itemsQuery;
    res.json({ items, pagination });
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

    // If signed in, let the user know if they already submitted a private claim for this item.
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
    const item = await Item.create({
      type: req.body?.type,
      category: req.body?.category,
      title: req.body?.title,
      description: req.body?.description,
      location: req.body?.location,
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

    const updates = req.body || {};
    for (const field of editableFields) {
      if (Object.hasOwn(updates, field)) item[field] = updates[field];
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
    // Remove claims linked to this item so no orphaned pending claims remain.
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    if (!["open", "resolved"].includes(req.body?.status)) {
      return next(new AppError("Status must be open or resolved", 400));
    }
    const item = await Item.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!item) return next(new AppError("Item not found", 404));
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

export { listItems, getMyItems, getItem, createItem, updateItem, deleteItem, updateStatus };
