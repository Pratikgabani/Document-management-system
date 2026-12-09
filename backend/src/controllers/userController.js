const userService = require('../services/userService');

const getUsers = async (req, res, next) => {
  try {
    const users = await userService.listUsers();
    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const updated = await userService.updateUser(req.params.id, req.body || {}, req.user._id);
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsers,
  updateUser,
};
