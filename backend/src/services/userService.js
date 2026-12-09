const mongoose = require('mongoose');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { toUserDTO } = require('./authService');

/**
 * Lists all users with their uploaded document counts (admin only).
 */
const listUsers = async () => {
  const users = await User.aggregate([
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
    { $sort: { createdAt: -1 } },
  ]);

  return users;
};

/**
 * Updates a user's role or active status with self-protection guards.
 */
const updateUser = async (targetUserId, updates, actingAdminId) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new ApiError(400, 'Invalid user ID');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isSelf = targetUserId.toString() === actingAdminId.toString();

  if (updates.role !== undefined) {
    if (!['admin', 'user'].includes(updates.role)) {
      throw new ApiError(400, 'Role must be either "admin" or "user"');
    }
    if (isSelf && updates.role !== 'admin') {
      throw new ApiError(400, 'You cannot remove your own admin privileges');
    }
    user.role = updates.role;
  }

  if (updates.isActive !== undefined) {
    if (typeof updates.isActive !== 'boolean') {
      throw new ApiError(400, 'isActive must be a boolean value');
    }
    if (isSelf && updates.isActive === false) {
      throw new ApiError(400, 'You cannot deactivate your own account');
    }
    user.isActive = updates.isActive;
  }

  await user.save();
  return toUserDTO(user);
};

module.exports = {
  listUsers,
  updateUser,
};
