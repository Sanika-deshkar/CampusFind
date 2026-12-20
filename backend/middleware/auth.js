import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

const generateToken = (user) => {
  return jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "30d" }
  );
};

const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

const auth = async (req, res, next) => {
  const header = req.headers.authorization || req.headers.Authorization;
  if (typeof header !== "string" || !/^Bearer\s+\S+$/i.test(header)) {
    return next(new AppError("Access token required", 401));
  }
  const token = header.trim().split(/\s+/)[1];
  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).select("_id role");
    if (!user) return next(new AppError("Invalid or expired token", 401));
    req.user = { userId: user._id.toString(), role: user.role };
    next();
  } catch (err) {
    return next(new AppError("Invalid or expired token", 401));
  }
};

const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) return next();
  if (typeof header !== "string" || !/^Bearer\s+\S+$/i.test(header)) {
    return next(new AppError("Invalid authorization header", 401));
  }
  try {
    const decoded = verifyToken(header.trim().split(/\s+/)[1]);
    const user = await User.findById(decoded.userId).select("_id role");
    if (!user) return next(new AppError("Invalid or expired token", 401));
    req.user = { userId: user._id.toString(), role: user.role };
    next();
  } catch (err) {
    next(new AppError("Invalid or expired token", 401));
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError("Admin access required", 403));
  }
  next();
};

export { generateToken, auth, optionalAuth, requireAdmin };
