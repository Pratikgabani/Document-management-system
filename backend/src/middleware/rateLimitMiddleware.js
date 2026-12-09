const rateLimit = require('express-rate-limit');

/**
 * Basic rate limiter for public authentication routes (login and registration).
 * Protects against brute-force and credential-stuffing attacks.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
    });
  },
});

module.exports = {
  authRateLimiter,
};
