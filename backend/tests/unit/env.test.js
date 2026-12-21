import { describe, expect, it } from "vitest";
import { parseCorsOrigins, validateEnv } from "../../config/env.js";

describe("validateEnv", () => {
  it("parses valid development environment with defaults", () => {
    const config = validateEnv({ JWT_SECRET: "dev-secret-value" });
    expect(config.port).toBe(5000);
    expect(config.mongoUri).toBe("mongodb://127.0.0.1:27017/campusfind");
    expect(config.jwtExpiresIn).toBe("7d");
    expect(config.bcryptSaltRounds).toBe(10);
    expect(config.isProduction).toBe(false);
  });

  it("throws when JWT_SECRET is missing", () => {
    expect(() => validateEnv({})).toThrow(/JWT_SECRET/);
  });

  it("enforces strong JWT_SECRET and MONGO_URI in production", () => {
    expect(() =>
      validateEnv({ NODE_ENV: "production", JWT_SECRET: "short", MONGO_URI: "mongodb://db/app" })
    ).toThrow(/at least 32 characters/);

    expect(() =>
      validateEnv({ NODE_ENV: "production", JWT_SECRET: "a".repeat(32) })
    ).toThrow(/MONGO_URI is required/);

    const config = validateEnv({
      NODE_ENV: "production",
      JWT_SECRET: "a".repeat(32),
      MONGO_URI: "mongodb+srv://cluster/app",
      CORS_ORIGINS: "https://app.example.com/, https://admin.example.com",
      TRUST_PROXY: "true"
    });
    expect(config.corsOrigins).toEqual(["https://app.example.com", "https://admin.example.com"]);
    expect(config.trustProxy).toBe(1);
  });

  it("rejects invalid PORT and BCRYPT_SALT_ROUNDS", () => {
    expect(() => validateEnv({ JWT_SECRET: "ok", PORT: "abc" })).toThrow(/PORT/);
    expect(() => validateEnv({ JWT_SECRET: "ok", BCRYPT_SALT_ROUNDS: "20" })).toThrow(/BCRYPT_SALT_ROUNDS/);
  });
});

describe("parseCorsOrigins", () => {
  it("falls back to local Vite dev origins when empty", () => {
    expect(parseCorsOrigins("")).toEqual(["http://localhost:5173", "http://127.0.0.1:5173"]);
  });

  it("trims whitespace and trailing slashes", () => {
    expect(parseCorsOrigins(" https://a.com/ , https://b.com ")).toEqual([
      "https://a.com",
      "https://b.com"
    ]);
  });
});
