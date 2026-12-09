const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { getJwtSecret } = require('../config/auth');
const { isTokenRevoked } = require('../utils/tokenBlacklist');

/**
 * Verifies the Bearer JWT, checks revocation and user active status, and attaches req.user.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please provide a valid Bearer token.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.');
    }

    if (isTokenRevoked(token)) {
      throw new ApiError(401, 'Session has been logged out. Please sign in again.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Session expired. Please sign in again.');
      }
      throw new ApiError(401, 'Invalid authentication token.');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new ApiError(401, 'User account no longer exists.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account is deactivated. Contact an administrator.');
    }

    req.user = user;
    req.authToken = token;
    req.authPayload = decoded;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Restricts route access to users whose role is included in allowedRoles.
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }

  return next();
};

module.exports = {
  authenticate,
  authorize,
};
