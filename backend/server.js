import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "./config/db.js";
import { validateEnv } from "./config/env.js";
import { createApp } from "./app.js";
import { logger } from "./utils/logger.js";

const start = async () => {
  const config = validateEnv(process.env);
  const app = createApp({
    corsOrigins: config.corsOrigins,
    trustProxy: config.trustProxy
  });

  await connectDB(config.mongoUri);
  logger.info("mongodb_connected", { env: config.nodeEnv });

  const server = app.listen(config.port, () => {
    logger.info("server_started", { port: config.port, env: config.nodeEnv });
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("shutdown_started", { signal });

    const forceTimer = setTimeout(() => {
      logger.error("shutdown_forced", { signal });
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
      try {
        await mongoose.disconnect();
        logger.info("shutdown_complete", { signal });
        process.exit(0);
      } catch (err) {
        logger.error("shutdown_error", { message: err.message });
        process.exit(1);
      }
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

start().catch((err) => {
  logger.error("startup_failed", { message: err.message });
  process.exit(1);
});
