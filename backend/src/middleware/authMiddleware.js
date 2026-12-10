const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auditService = require('../services/auditService');
const ApiError = require('../utils/ApiError');
const {
  AUTH_COOKIE_NAME,
  getAllowedOrigins,
  getJwtSecret,
  normalizeOrigin,
} = require('../config/auth');
const { isTokenRevoked } = require('../utils/tokenBlacklist');

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Mitigates CSRF on state-changing cookie-authenticated requests by verifying Origin/Referer
 * against the configured CLIENT_URL allowlist when browser origin headers are present.
 */
const verifyCookieOrigin = (req) => {
  if (SAFE_HTTP_METHODS.has(req.method)) return;

  const allowedOrigins = getAllowedOrigins();
  const origin = req.headers.origin;
  if (origin) {
    if (!allowedOrigins.includes(normalizeOrigin(origin))) {
      throw new ApiError(403, 'Cross-origin state-changing request rejected');
    }
    return;
  }

  const referer = req.headers.referer;
  if (referer) {
    let refererOrigin = '';
    try {
      refererOrigin = normalizeOrigin(new URL(referer).origin);
    } catch {
      refererOrigin = '';
    }
    if (!refererOrigin || !allowedOrigins.includes(refererOrigin)) {
      throw new ApiError(403, 'Cross-site referer rejected for authenticated request');
    }
  }
};

/**
 * Extracts JWT from the HttpOnly cookie (preferred) or Authorization Bearer header.
 */
const extractTokenFromRequest = (req) => {
  const cookieToken = req.cookies && req.cookies[AUTH_COOKIE_NAME];
  if (cookieToken && typeof cookieToken === 'string') {
    return { token: cookieToken.trim(), source: 'cookie' };
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), source: 'bearer' };
  }

  return { token: '', source: null };
};

/**
 * Verifies the JWT, checks revocation and user active status, and attaches req.user.
 */
const authenticate = async (req, res, next) => {
  try {
    const { token, source } = extractTokenFromRequest(req);
    if (!token) {
      throw new ApiError(401, 'Authentication required. Please sign in.');
    }

    if (source === 'cookie') {
      verifyCookieOrigin(req);
    }

    if (isTokenRevoked(token)) {
      await auditService.recordAuditEvent({
        action: 'SUSPICIOUS_AUTH',
        entityType: 'authentication',
        entityName: req.originalUrl,
        description: 'Attempted reuse of a logged-out JWT token',
        status: 'failed',
        metadata: { reason: 'revoked_token_reuse', method: req.method, path: req.originalUrl },
        req,
      });
      throw new ApiError(401, 'Session has been logged out. Please sign in again.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Session expired. Please sign in again.');
      }
      await auditService.recordAuditEvent({
        action: 'SUSPICIOUS_AUTH',
        entityType: 'authentication',
        entityName: req.originalUrl,
        description: 'Rejected invalid or tampered JWT token',
        status: 'failed',
        metadata: { reason: 'invalid_jwt', method: req.method, path: req.originalUrl },
        req,
      });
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
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }

  return next();
};

/**
 * Allows either standard cookie/Bearer auth OR a short-lived document-bound preview token (?pt=).
 * Never allows ?pt= on ?format=json metadata generation or non-GET routes.
 */
const authenticatePreview = async (req, res, next) => {
  const previewToken = typeof req.query.pt === 'string' ? req.query.pt.trim() : '';
  if (!previewToken || req.query.format === 'json') {
    return authenticate(req, res, next);
  }

  try {
    let decoded;
    try {
      decoded = jwt.verify(previewToken, getJwtSecret());
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Preview URL has expired. Please reload the preview.');
      }
      throw new ApiError(401, 'Invalid preview URL token.');
    }

    if (decoded.purpose !== 'document_preview') {
      await auditService.recordAuditEvent({
        action: 'SUSPICIOUS_AUTH',
        entityType: 'authentication',
        entityId: req.params.id,
        entityName: req.originalUrl,
        description: 'Rejected preview request with mismatched token purpose',
        status: 'failed',
        metadata: { reason: 'invalid_preview_purpose', path: req.originalUrl },
        req,
      });
      throw new ApiError(401, 'Invalid preview token purpose.');
    }

    if (decoded.docId !== req.params.id) {
      await auditService.recordAuditEvent({
        action: 'SUSPICIOUS_AUTH',
        entityType: 'authentication',
        entityId: req.params.id,
        entityName: req.originalUrl,
        description: 'Rejected preview request where token document ID did not match target resource',
        status: 'failed',
        metadata: { reason: 'preview_token_scope_mismatch', path: req.originalUrl },
        req,
      });
      throw new ApiError(403, 'Preview token is not authorized for this document.');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new ApiError(401, 'User account no longer exists.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Your account is deactivated. Contact an administrator.');
    }

    if (!['admin', 'user'].includes(user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action.');
    }

    req.user = user;
    req.authPayload = decoded;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  authenticate,
  authenticatePreview,
  authorize: authorizeRoles,
  authorizeRoles,
};
