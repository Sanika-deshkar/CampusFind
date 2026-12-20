import Item from "../models/Item.js";
import AppError from "../utils/AppError.js";

const editableFields = ["type", "category", "title", "description", "location"];

const isOwnerOrAdmin = (item, user) =>
  Boolean(user && (user.role === "admin" || item.owner.toString() === user.userId));

const listItems = async (req, res, next) => {
  try {
    const filter = { isPublic: true };
    if (req.query.type) filter.type = req.query.type;
    if (req.query.category) filter.category = req.query.category;
    const items = await Item.find(filter).sort({ createdAt: -1 });
    res.json({ items });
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
    res.json({ item });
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
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!item) return next(new AppError("Item not found", 404));
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

export { listItems, getMyItems, getItem, createItem, updateItem, deleteItem, updateStatus };
