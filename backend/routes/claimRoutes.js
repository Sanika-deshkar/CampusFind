import express from "express";
import { auth, requireAdmin } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validation.js";
import {
  createClaim,
  getMyClaims,
  getAllClaims,
  decideClaim
} from "../controllers/claimController.js";

const router = express.Router();

router.use(auth);
router.post("/", createClaim);
router.get("/mine", getMyClaims);
router.get("/", requireAdmin, getAllClaims);
router.patch("/:id/status", requireAdmin, validateObjectId, decideClaim);

export default router;
