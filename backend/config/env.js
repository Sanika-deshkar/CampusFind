const parsePositiveInt = (value, fallback, label) => {
  if (value === undefined || value === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
};

export const parseCorsOrigins = (raw) => {
  if (!raw || !raw.trim()) {
    return ["http://localhost:5173", "http://127.0.0.1:5173"];
  }
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

export const validateEnv = (env = process.env) => {
  const nodeEnv = env.NODE_ENV || "development";
  const isProduction = nodeEnv === "production";
  const port = parsePositiveInt(env.PORT, 5000, "PORT");
  const mongoUri = (env.MONGO_URI || "").trim() || (isProduction ? "" : "mongodb://127.0.0.1:27017/campusfind");
  const jwtSecret = (env.JWT_SECRET || "").trim();
  const jwtExpiresIn = (env.JWT_EXPIRES_IN || "7d").trim();
  const bcryptSaltRounds = parsePositiveInt(env.BCRYPT_SALT_ROUNDS, 10, "BCRYPT_SALT_ROUNDS");

  if (!mongoUri) {
    throw new Error("MONGO_URI is required in production");
  }
  if (!jwtSecret) {
    throw new Error("JWT_SECRET environment variable is required");
  }
  if (isProduction && jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
  }
  if (bcryptSaltRounds < 4 || bcryptSaltRounds > 15) {
    throw new Error("BCRYPT_SALT_ROUNDS must be between 4 and 15");
  }

  return {
    nodeEnv,
    isProduction,
    port,
    mongoUri,
    jwtSecret,
    jwtExpiresIn,
    bcryptSaltRounds,
    corsOrigins: parseCorsOrigins(env.CORS_ORIGINS || env.FRONTEND_URL),
    trustProxy: env.TRUST_PROXY === "true" ? 1 : env.TRUST_PROXY === "false" ? false : false
  };
};
