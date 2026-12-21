import AppError from "../utils/AppError.js";

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxAttempts = 10,
  maxTrackedIps = 10000,
  skipSuccessfulRequests = false,
  message = "Too many requests. Try again later."
} = {}) => {
  const attemptsByIp = new Map();

  const limiter = (req, res, next) => {
    if (process.env.DISABLE_RATE_LIMIT === "true") return next();

    const now = Date.now();
    while (attemptsByIp.size > 0) {
      const oldestEntry = attemptsByIp.entries().next().value;
      if (oldestEntry[1].resetAt > now) break;
      attemptsByIp.delete(oldestEntry[0]);
    }

    const key = req.ip || "unknown";
    let attempt = attemptsByIp.get(key);
    if (!attempt || attempt.resetAt <= now) {
      if (attempt) attemptsByIp.delete(key);
      if (attemptsByIp.size >= maxTrackedIps) {
        const oldestAttempt = attemptsByIp.values().next().value;
        res.setHeader("Retry-After", Math.ceil((oldestAttempt.resetAt - now) / 1000));
        return next(new AppError("Rate limiter is at capacity. Try again later.", 429));
      }
      attempt = { count: 0, resetAt: now + windowMs };
      attemptsByIp.set(key, attempt);
    }

    if (attempt.count >= maxAttempts) {
      res.setHeader("Retry-After", Math.ceil((attempt.resetAt - now) / 1000));
      return next(new AppError(message, 429));
    }

    if (skipSuccessfulRequests) {
      res.on("finish", () => {
        if (res.statusCode >= 400) {
          attempt.count += 1;
        }
      });
    } else {
      attempt.count += 1;
    }

    return next();
  };

  limiter.reset = () => attemptsByIp.clear();
  return limiter;
};
