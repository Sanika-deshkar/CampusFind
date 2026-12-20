
const express = require("express");
const { auth } = require("../middleware/auth");
const { register, login, me } = require("../controllers/authController");

const router = express.Router();

// POST /api/auth/register
router.post("/register", register);

// POST /api/auth/login
router.post("/login", login);

// GET /api/auth/me (auth protected)
router.get("/me", auth, me);

module.exports = router;
