import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import errorHandler from "./middleware/errorHandler.js";
import requestLogger from "./middleware/requestLogger.js";
import AppError from "./utils/AppError.js";
import { parseCorsOrigins } from "./config/env.js";
import authRoutes from "./routes/authRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import claimRoutes from "./routes/claimRoutes.js";

export const createApp = ({ corsOrigins, trustProxy = false } = {}) => {
  const app = express();
  const allowedOrigins = corsOrigins || parseCorsOrigins(process.env.CORS_ORIGINS || process.env.FRONTEND_URL);

  app.disable("x-powered-by");
  if (trustProxy) app.set("trust proxy", trustProxy);

  app.use(requestLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser requests (no Origin header) and explicitly allowed origins.
        if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
          return callback(null, true);
        }
        return callback(new AppError("Origin not allowed by CORS", 403));
      },
      credentials: false
    })
  );
  app.use(express.json({ limit: "100kb" }));

  // DB-aware health check (returns 503 when MongoDB is unavailable).
  app.get("/api/health", (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? "ok" : "degraded",
      service: "campusfind-backend",
      database: dbReady ? "connected" : "disconnected"
    });
  });

  // API routes
  app.use("/api/auth", authRoutes);
  app.use("/api/items", itemRoutes);
  app.use("/api/claims", claimRoutes);

  // 404 for unmatched routes
  app.use((_req, _res, next) => {
    next(new AppError("Not found", 404));
  });

  app.use(errorHandler);
  return app;
};

export default createApp();
