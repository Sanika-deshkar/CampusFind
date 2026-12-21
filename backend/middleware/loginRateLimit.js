import { createRateLimiter } from "./rateLimit.js";

const loginRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Try again later."
});

export const registerRateLimit = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxAttempts: 20,
  message: "Too many registration attempts. Try again later."
});

export default loginRateLimit;
