import express from "express";
import { auth } from "../middleware/auth.js";
import loginRateLimit, { registerRateLimit } from "../middleware/loginRateLimit.js";
import { register, login, me, logout } from "../controllers/authController.js";

const router = express.Router();

// POST /api/auth/register
router.post("/register", registerRateLimit, register);

// POST /api/auth/login
router.post("/login", loginRateLimit, login);

// GET /api/auth/me (auth protected)
router.get("/me", auth, me);

// POST /api/auth/logout (revokes existing tokens by bumping tokenVersion)
router.post("/logout", auth, logout);

export default router;
