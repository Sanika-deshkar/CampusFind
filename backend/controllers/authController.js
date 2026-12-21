import User from "../models/User.js";
import { generateToken } from "../middleware/auth.js";

const formatUser = (user) => ({
  id: user._id,
  name: user.name || "",
  email: user.email,
  role: user.role
});

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ error: { message: "Email and password are required" } });
    }
    if (name !== undefined && typeof name !== "string") {
      return res.status(400).json({ error: { message: "Name must be a string" } });
    }
    if (password.length > 72) {
      return res.status(400).json({ error: { message: "Password cannot exceed 72 characters" } });
    }

    const normalizedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      role: "student"
    });

    const token = generateToken(user);
    res.status(201).json({ token, user: formatUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ error: { message: "Email and password are required" } });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: { message: "Invalid credentials" } });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: { message: "Invalid credentials" } });
    }

    const token = generateToken(user);
    res.json({ token, user: formatUser(user) });
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: { message: "User not found" } });
    }
    res.json({ user: formatUser(user) });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.userId, { $inc: { tokenVersion: 1 } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

export { register, login, me, logout };
