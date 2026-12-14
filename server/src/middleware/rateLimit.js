import rateLimit from 'express-rate-limit';

/**
 * Small per-IP limit for vulnerable endpoints. It does not make a lab "safe";
 * it prevents accidental request loops from hammering MySQL or locking the UI.
 */
function rateLimitHandler(req, res) {
  res.status(429).json({
    ok: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many lab requests in one minute. Wait a moment and try again.',
    },
  });
}

/** Stricter limit for intentionally insecure routes. */
export const vulnerableLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler,
});

/** Normal limit for the fixed implementation of the same feature. */
export const labLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: rateLimitHandler,
});
