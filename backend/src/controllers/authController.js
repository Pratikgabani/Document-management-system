const authService = require('../services/authService');
const auditService = require('../services/auditService');
const { sanitizeText } = require('../utils/fileValidation');
const {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} = require('../config/auth');

const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body || {});
    res.cookie(AUTH_COOKIE_NAME, result.token, getAuthCookieOptions(req));

    await auditService.recordAuditEvent({
      actor: result.user,
      action: 'REGISTER_SUCCESS',
      entityType: 'authentication',
      entityId: result.user._id,
      entityName: result.user.email,
      description: `Registered new user account (${result.user.email})`,
      status: 'success',
      metadata: { role: result.user.role },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: { user: result.user },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await authService.loginUser(req.body || {});
    res.cookie(AUTH_COOKIE_NAME, result.token, getAuthCookieOptions(req));

    await auditService.recordAuditEvent({
      actor: result.user,
      action: 'LOGIN_SUCCESS',
      entityType: 'authentication',
      entityId: result.user._id,
      entityName: result.user.email,
      description: `Signed in successfully (${result.user.email})`,
      status: 'success',
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Signed in successfully',
      data: { user: result.user },
    });
  } catch (err) {
    const failureMeta = err.auditFailure || {};
    const attemptedEmail =
      failureMeta.email ||
      (req.body && req.body.email ? sanitizeText(String(req.body.email)).toLowerCase() : null);
    const matchedActor = failureMeta.actor || null;

    await auditService.recordAuditEvent({
      actor: matchedActor,
      actorEmail: attemptedEmail,
      actorRole: matchedActor ? matchedActor.role : 'anonymous',
      action: 'LOGIN_FAILED',
      entityType: 'authentication',
      entityId: matchedActor ? matchedActor._id : null,
      entityName: attemptedEmail || 'Unknown account',
      description: `Failed login attempt${attemptedEmail ? ` for ${attemptedEmail}` : ''}: ${err.message}`,
      status: 'failed',
      metadata: {
        reason: failureMeta.reason || 'authentication_failed',
        statusCode: err.statusCode || 401,
      },
      req,
    });

    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser(req.authToken, req.authPayload);
    res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions(req));

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'LOGOUT_SUCCESS',
      entityType: 'authentication',
      entityId: req.user ? req.user._id : null,
      entityName: req.user ? req.user.email : '',
      description: `Signed out successfully${req.user ? ` (${req.user.email})` : ''}`,
      status: 'success',
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Signed out successfully',
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = authService.getCurrentUser(req.user);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
};
