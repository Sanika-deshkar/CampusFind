import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new AppError("Server authentication is misconfigured", 500);
  return secret;
};

const generateToken = (user) => {
  return jwt.sign(
    { userId: user._id, role: user.role, tv: user.tokenVersion || 0 },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

const loadAuthenticatedUser = async (token) => {
  const decoded = verifyToken(token);
  const user = await User.findById(decoded.userId).select("_id role tokenVersion");
  if (!user) return null;
  if ((decoded.tv ?? 0) !== (user.tokenVersion || 0)) return null;
  return { userId: user._id.toString(), role: user.role };
};

const auth = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (typeof header !== "string" || !/^Bearer\s+\S+$/i.test(header)) {
    return next(new AppError("Access token required", 401));
  }
  const token = header.trim().split(/\s+/)[1];
  try {
    const authUser = await loadAuthenticatedUser(token);
    if (!authUser) return next(new AppError("Invalid or expired token", 401));
    req.user = authUser;
    return next();
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }
};

const optionalAuth = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header) return next();
  if (typeof header !== "string" || !/^Bearer\s+\S+$/i.test(header)) {
    return next(new AppError("Invalid authorization header", 401));
  }
  const token = header.trim().split(/\s+/)[1];
  try {
    const authUser = await loadAuthenticatedUser(token);
    if (!authUser) return next(new AppError("Invalid or expired token", 401));
    req.user = authUser;
    return next();
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }
};

const requireAdmin = (req, _res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError("Admin access required", 403));
  }
  return next();
};

export { generateToken, verifyToken, auth, optionalAuth, requireAdmin };
