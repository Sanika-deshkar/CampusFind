import AppError from "../utils/AppError.js";
import { logger } from "../utils/logger.js";

const errorHandler = (err, req, res, _next) => {
  const requestId = req?.requestId;

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        details: err.details || {}
      }
    });
  }

  // Malformed JSON request body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: { message: "Invalid JSON payload" } });
  }

  // Body exceeds configured express.json() limit
  if (err.type === "entity.too.large" || err.status === 413) {
    return res.status(413).json({ error: { message: "Request payload too large" } });
  }

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    return res.status(400).json({ error: { message: "Validation failed", details } });
  }

  // Invalid type / cast error (e.g., object supplied where string or ObjectId expected)
  if (err.name === "CastError") {
    return res.status(400).json({
      error: { message: `Invalid value for ${err.path || "field"}` }
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    return res.status(409).json({ error: { message: "Resource already exists" } });
  }

  // MongoDB connectivity errors
  if (err.name === "MongoNetworkError" || err.name === "MongooseServerSelectionError") {
    logger.error("database_error", { requestId, name: err.name, message: err.message });
    return res.status(503).json({ error: { message: "Database temporarily unavailable" } });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({ error: { message: "Invalid or expired token" } });
  }

  logger.error("unhandled_error", {
    requestId,
    method: req?.method,
    path: req?.originalUrl?.split("?")[0],
    name: err?.name,
    message: err?.message
  });
  return res.status(500).json({ error: { message: "Internal server error" } });
};

export default errorHandler;
