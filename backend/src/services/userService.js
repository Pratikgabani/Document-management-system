const mongoose = require('mongoose');
const Document = require('../models/Document');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { escapeRegex, sanitizeText } = require('../utils/fileValidation');
const { toUserDTO } = require('./authService');

/**
 * Ensures at least one other active administrator remains before demoting or deactivating an admin.
 */
const ensureNotLastActiveAdmin = async (user) => {
  if (user.role === 'admin' && user.isActive) {
    const otherActiveAdmins = await User.countDocuments({
      _id: { $ne: user._id },
      role: 'admin',
      isActive: true,
    });
    if (otherActiveAdmins === 0) {
      throw new ApiError(
        400,
        'Cannot deactivate or demote the last active administrator in the system'
      );
    }
  }
};

/**
 * Lists users with optional search, role/status filtering, pagination, and document counts.
 */
const listUsers = async (queryParams = {}) => {
  const { search = '', role = '', isActive = '', page = '1', limit = '20' } = queryParams;

  const match = {};
  const trimmedSearch = sanitizeText(search);
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    match.$or = [{ name: regex }, { email: regex }];
  }

  if (role && ['admin', 'user'].includes(role)) {
    match.role = role;
  }

  if (isActive === 'true' || isActive === true) {
    match.isActive = true;
  } else if (isActive === 'false' || isActive === false) {
    match.isActive = false;
  }

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [users, totalRecords] = await Promise.all([
    User.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: parsedLimit },
      {
        $lookup: {
          from: 'documents',
          localField: '_id',
          foreignField: 'uploadedBy',
          as: 'docs',
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          email: 1,
          role: 1,
          isActive: 1,
          createdAt: 1,
          updatedAt: 1,
          documentCount: { $size: '$docs' },
        },
      },
    ]),
    User.countDocuments(match),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalRecords / parsedLimit));

  return {
    users,
    pagination: {
      totalRecords,
      totalPages,
      currentPage: parsedPage,
      limit: parsedLimit,
      hasNextPage: parsedPage < totalPages,
      hasPrevPage: parsedPage > 1,
    },
  };
};

/**
 * Retrieves a single user by ID with their uploaded document count (password excluded).
 */
const getUserById = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, 'Invalid user ID');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const documentCount = await Document.countDocuments({ uploadedBy: user._id });
  return {
    ...toUserDTO(user),
    documentCount,
  };
};

/**
 * Updates a user's active status with self-protection and last-active-admin protection.
 */
const updateUserStatus = async (targetUserId, isActive, actingAdminId) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new ApiError(400, 'Invalid user ID');
  }

  if (typeof isActive !== 'boolean') {
    throw new ApiError(400, 'isActive must be a boolean value');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const snapshot = {
    targetName: user.name,
    targetEmail: user.email,
    previousStatus: user.isActive,
  };

  const isSelf = targetUserId.toString() === actingAdminId.toString();
  if (isSelf && isActive === false) {
    const err = new ApiError(400, 'You cannot deactivate your own account');
    err._auditSnapshot = snapshot;
    throw err;
  }

  if (isActive === false) {
    try {
      await ensureNotLastActiveAdmin(user);
    } catch (guardErr) {
      guardErr._auditSnapshot = snapshot;
      throw guardErr;
    }
  }

  user.isActive = isActive;
  await user.save();

  const documentCount = await Document.countDocuments({ uploadedBy: user._id });
  const result = { ...toUserDTO(user), documentCount };
  Object.defineProperty(result, '_auditMeta', { value: snapshot, enumerable: false });
  return result;
};

/**
 * Updates a user's role with self-protection and last-active-admin protection.
 */
const updateUserRole = async (targetUserId, role, actingAdminId) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new ApiError(400, 'Invalid user ID');
  }

  if (!['admin', 'user'].includes(role)) {
    throw new ApiError(400, 'Role must be either "admin" or "user"');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const snapshot = {
    targetName: user.name,
    targetEmail: user.email,
    previousRole: user.role,
  };

  const isSelf = targetUserId.toString() === actingAdminId.toString();
  if (isSelf && role !== 'admin') {
    const err = new ApiError(400, 'You cannot remove your own admin privileges');
    err._auditSnapshot = snapshot;
    throw err;
  }

  if (role !== 'admin') {
    try {
      await ensureNotLastActiveAdmin(user);
    } catch (guardErr) {
      guardErr._auditSnapshot = snapshot;
      throw guardErr;
    }
  }

  user.role = role;
  await user.save();

  const documentCount = await Document.countDocuments({ uploadedBy: user._id });
  const result = { ...toUserDTO(user), documentCount };
  Object.defineProperty(result, '_auditMeta', { value: snapshot, enumerable: false });
  return result;
};

/**
 * Combined user update helper (supports updating role and/or status).
 */
const updateUser = async (targetUserId, updates, actingAdminId) => {
  if (updates.role === undefined && updates.isActive === undefined) {
    throw new ApiError(400, 'Provide at least one updatable field: role or isActive');
  }

  let updated = null;
  let roleMeta = null;
  let statusMeta = null;

  if (updates.role !== undefined) {
    updated = await updateUserRole(targetUserId, updates.role, actingAdminId);
    roleMeta = updated._auditMeta || null;
  }
  if (updates.isActive !== undefined) {
    updated = await updateUserStatus(targetUserId, updates.isActive, actingAdminId);
    statusMeta = updated._auditMeta || null;
  }

  if (updated) {
    Object.defineProperty(updated, '_auditMeta', {
      value: { roleMeta, statusMeta },
      enumerable: false,
    });
  }
  return updated;
};

module.exports = {
  listUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  updateUser,
};
