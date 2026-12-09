const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { getJwtExpiresIn, getJwtSecret } = require('../config/auth');
const { sanitizeText } = require('../utils/fileValidation');
const { revokeToken } = require('../utils/tokenBlacklist');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toUserDTO = (user) => {
  const obj = typeof user.toObject === 'function' ? user.toObject() : user;
  return {
    _id: obj._id,
    name: obj.name,
    email: obj.email,
    role: obj.role,
    isActive: obj.isActive,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

const signAuthToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: getJwtExpiresIn() }
  );

/**
 * Registers a new regular user account (always role: 'user').
 */
const registerUser = async ({ name, email, password }) => {
  const cleanName = sanitizeText(name);
  const cleanEmail = sanitizeText(email).toLowerCase();

  if (!cleanName || cleanName.length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters long');
  }
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    throw new ApiError(400, 'Please provide a valid email address');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long');
  }

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    password,
    role: 'user',
    isActive: true,
  });

  const token = signAuthToken(user);
  return {
    token,
    user: toUserDTO(user),
  };
};

/**
 * Authenticates a user with email and password and returns a signed JWT.
 */
const loginUser = async ({ email, password }) => {
  const cleanEmail = sanitizeText(email).toLowerCase();

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    const err = new ApiError(400, 'Please provide a valid email address');
    err.auditFailure = { reason: 'invalid_email', email: cleanEmail };
    throw err;
  }
  if (typeof password !== 'string' || !password) {
    const err = new ApiError(400, 'Password is required');
    err.auditFailure = { reason: 'missing_password', email: cleanEmail };
    throw err;
  }

  const user = await User.findOne({ email: cleanEmail }).select('+password');
  if (!user) {
    const err = new ApiError(401, 'Invalid email or password');
    err.auditFailure = { reason: 'invalid_credentials', email: cleanEmail };
    throw err;
  }

  const passwordValid = await user.comparePassword(password);
  if (!passwordValid) {
    const err = new ApiError(401, 'Invalid email or password');
    err.auditFailure = { actor: toUserDTO(user), reason: 'invalid_credentials', email: user.email };
    throw err;
  }

  if (!user.isActive) {
    const err = new ApiError(
      403,
      'Your account has been deactivated. Please contact an administrator.'
    );
    err.auditFailure = { actor: toUserDTO(user), reason: 'account_deactivated', email: user.email };
    throw err;
  }

  const token = signAuthToken(user);
  return {
    token,
    user: toUserDTO(user),
  };
};

/**
 * Revokes the current JWT so it cannot be reused after logout.
 */
const logoutUser = async (token, payload) => {
  revokeToken(token, payload && payload.exp);
  return { loggedOut: true };
};

const getCurrentUser = (user) => toUserDTO(user);

module.exports = {
  toUserDTO,
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
};
