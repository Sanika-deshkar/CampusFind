import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "../../middleware/rateLimit.js";

const runLimiter = (limiter, ip = "127.0.0.1", statusCode = 401) => {
  const req = { ip };
  const res = new EventEmitter();
  res.statusCode = statusCode;
  res.headers = {};
  res.setHeader = vi.fn((key, val) => {
    res.headers[key] = val;
  });

  let nextErr;
  limiter(req, res, (err) => {
    nextErr = err;
  });
  if (!nextErr) res.emit("finish");
  return { err: nextErr, res };
};

describe("createRateLimiter", () => {
  it("blocks requests with 429 and Retry-After once maxAttempts is reached", () => {
    const limiter = createRateLimiter({ maxAttempts: 2, windowMs: 60000 });
    expect(runLimiter(limiter).err).toBeUndefined();
    expect(runLimiter(limiter).err).toBeUndefined();
    const blocked = runLimiter(limiter);
    expect(blocked.err?.statusCode).toBe(429);
    expect(blocked.res.headers["Retry-After"]).toBeGreaterThan(0);
  });

  it("does not count successful requests when skipSuccessfulRequests is true", () => {
    const limiter = createRateLimiter({ maxAttempts: 2, skipSuccessfulRequests: true });
    expect(runLimiter(limiter, "10.0.0.1", 200).err).toBeUndefined();
    expect(runLimiter(limiter, "10.0.0.1", 200).err).toBeUndefined();
    expect(runLimiter(limiter, "10.0.0.1", 200).err).toBeUndefined();

    expect(runLimiter(limiter, "10.0.0.1", 401).err).toBeUndefined();
    expect(runLimiter(limiter, "10.0.0.1", 401).err).toBeUndefined();
    expect(runLimiter(limiter, "10.0.0.1", 401).err?.statusCode).toBe(429);
  });
});
