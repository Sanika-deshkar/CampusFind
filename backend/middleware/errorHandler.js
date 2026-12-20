const AppError = require("../utils/AppError");

const errorHandler = (err, req, res, next) => {
  // Log error for debugging
  console.error(`${err.name}: ${err.message}`);

  // Handle known AppError instances
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        // Add error details for 404, etc.
        details: err.details || {}
      }
    });
  }

  // Handle Mongoose validation errors
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    return res.status(400).json({ error: { message: "Validation failed", details } });
  }

  // Handle MongoDB connection errors
  if (err.name === "MongoNetworkError") {
    return res.status(503).json({ error: { message: "Database connection failed" } });
  }

  // Handle JWT errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ error: { message: "Invalid or expired token" } });
  }

  // Handle any other errors as 500
  return res.status(500).json({ error: { message: "Internal server error" } });
};

module.exports = errorHandler;