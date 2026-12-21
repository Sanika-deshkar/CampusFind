import express from "express";
import { auth, optionalAuth, requireAdmin } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validation.js";
import {
  listItems,
  getStats,
  getMyItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  updateStatus
} from "../controllers/itemController.js";

const router = express.Router();

router.get("/", listItems);
router.get("/stats", getStats);
router.get("/mine", auth, getMyItems);
router.post("/", auth, createItem);
router.get("/:id", optionalAuth, validateObjectId, getItem);
router.patch("/:id/status", auth, requireAdmin, validateObjectId, updateStatus);
router.patch("/:id", auth, validateObjectId, updateItem);
router.delete("/:id", auth, validateObjectId, deleteItem);

export default router;
