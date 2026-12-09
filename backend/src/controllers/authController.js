const authService = require('../services/authService');
const {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} = require('../config/auth');

const register = async (req, res, next) => {
  try {
    const result = await authService.registerUser(req.body || {});
    res.cookie(AUTH_COOKIE_NAME, result.token, getAuthCookieOptions(req));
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
    res.status(200).json({
      success: true,
      message: 'Signed in successfully',
      data: { user: result.user },
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser(req.authToken, req.authPayload);
    res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions(req));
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
