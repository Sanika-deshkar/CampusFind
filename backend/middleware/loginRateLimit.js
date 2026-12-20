import AppError from "../utils/AppError.js";

const windowMs = 15 * 60 * 1000;
const maxAttempts = 10;
const maxTrackedIps = 10000;
const attemptsByIp = new Map();

const loginRateLimit = (req, res, next) => {
  const now = Date.now();
  while (attemptsByIp.size > 0) {
    const oldestEntry = attemptsByIp.entries().next().value;
    if (oldestEntry[1].resetAt > now) break;
    attemptsByIp.delete(oldestEntry[0]);
  }

  const attempt = attemptsByIp.get(req.ip);
  if (!attempt || attempt.resetAt <= now) {
    if (attempt) attemptsByIp.delete(req.ip);
    if (attemptsByIp.size >= maxTrackedIps) {
      const oldestAttempt = attemptsByIp.values().next().value;
      res.setHeader("Retry-After", Math.ceil((oldestAttempt.resetAt - now) / 1000));
      return next(new AppError("Login rate limiter is at capacity. Try again later.", 429));
    }
    attemptsByIp.set(req.ip, { count: 1, resetAt: now + windowMs });
    return next();
  }
  if (attempt.count >= maxAttempts) {
    res.setHeader("Retry-After", Math.ceil((attempt.resetAt - now) / 1000));
    return next(new AppError("Too many login attempts. Try again later.", 429));
  }
  attempt.count += 1;
  next();
};

export default loginRateLimit;
