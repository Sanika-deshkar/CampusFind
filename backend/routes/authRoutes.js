
import express from "express";
import { auth } from "../middleware/auth.js";
import loginRateLimit from "../middleware/loginRateLimit.js";
import { register, login, me } from "../controllers/authController.js";

const router = express.Router();

// POST /api/auth/register
router.post("/register", register);

// POST /api/auth/login
router.post("/login", loginRateLimit, login);

// GET /api/auth/me (auth protected)
router.get("/me", auth, me);

export default router;
