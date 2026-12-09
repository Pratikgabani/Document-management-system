const userService = require('../services/userService');
const auditService = require('../services/auditService');

const getUsers = async (req, res, next) => {
  try {
    const result = await userService.listUsers(req.query);
    res.status(200).json({
      success: true,
      data: result.users,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const updated = await userService.updateUserStatus(
      req.params.id,
      req.body && req.body.isActive,
      req.user._id
    );
    const meta = updated._auditMeta || {};

    await auditService.recordAuditEvent({
      actor: req.user,
      action: updated.isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
      entityType: 'user',
      entityId: updated._id,
      entityName: updated.email,
      description: `${updated.isActive ? 'Activated' : 'Deactivated'} user account "${updated.name}" (${updated.email})`,
      status: 'success',
      metadata: {
        targetUserName: updated.name,
        targetUserEmail: updated.email,
        previousStatus: meta.previousStatus,
        newStatus: updated.isActive,
      },
      req,
    });

    res.status(200).json({
      success: true,
      message: `User ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
      data: updated,
    });
  } catch (err) {
    const snapshot = err._auditSnapshot || {};
    const action = req.body && req.body.isActive === false ? 'USER_DEACTIVATE' : 'USER_ACTIVATE';
    await auditService.recordAuditEvent({
      actor: req.user,
      action,
      entityType: 'user',
      entityId: req.params.id,
      entityName: snapshot.targetEmail || '',
      description: `Failed user status update${snapshot.targetEmail ? ` for ${snapshot.targetEmail}` : ''}: ${err.message}`,
      status: 'failed',
      metadata: { reason: err.message, statusCode: err.statusCode || 500 },
      req,
    });
    next(err);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const updated = await userService.updateUserRole(
      req.params.id,
      req.body && req.body.role,
      req.user._id
    );
    const meta = updated._auditMeta || {};

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'USER_ROLE_CHANGE',
      entityType: 'user',
      entityId: updated._id,
      entityName: updated.email,
      description: `Changed role for "${updated.name}" (${updated.email}) to "${updated.role}"`,
      status: 'success',
      metadata: {
        targetUserName: updated.name,
        targetUserEmail: updated.email,
        previousRole: meta.previousRole,
        newRole: updated.role,
      },
      req,
    });

    res.status(200).json({
      success: true,
      message: `User role updated to "${updated.role}"`,
      data: updated,
    });
  } catch (err) {
    const snapshot = err._auditSnapshot || {};
    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'USER_ROLE_CHANGE',
      entityType: 'user',
      entityId: req.params.id,
      entityName: snapshot.targetEmail || '',
      description: `Failed user role change${snapshot.targetEmail ? ` for ${snapshot.targetEmail}` : ''}: ${err.message}`,
      status: 'failed',
      metadata: {
        reason: err.message,
        statusCode: err.statusCode || 500,
        attemptedRole: req.body ? req.body.role : undefined,
      },
      req,
    });
    next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const updated = await userService.updateUser(req.params.id, req.body || {}, req.user._id);
    const meta = updated._auditMeta || {};

    if (meta.roleMeta) {
      await auditService.recordAuditEvent({
        actor: req.user,
        action: 'USER_ROLE_CHANGE',
        entityType: 'user',
        entityId: updated._id,
        entityName: updated.email,
        description: `Changed role for "${updated.name}" (${updated.email}) to "${updated.role}"`,
        status: 'success',
        metadata: {
          targetUserName: updated.name,
          targetUserEmail: updated.email,
          previousRole: meta.roleMeta.previousRole,
          newRole: updated.role,
        },
        req,
      });
    }

    if (meta.statusMeta) {
      await auditService.recordAuditEvent({
        actor: req.user,
        action: updated.isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
        entityType: 'user',
        entityId: updated._id,
        entityName: updated.email,
        description: `${updated.isActive ? 'Activated' : 'Deactivated'} user account "${updated.name}" (${updated.email})`,
        status: 'success',
        metadata: {
          targetUserName: updated.name,
          targetUserEmail: updated.email,
          previousStatus: meta.statusMeta.previousStatus,
          newStatus: updated.isActive,
        },
        req,
      });
    }

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updated,
    });
  } catch (err) {
    const snapshot = err._auditSnapshot || {};
    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'USER_UPDATE',
      entityType: 'user',
      entityId: req.params.id,
      entityName: snapshot.targetEmail || '',
      description: `Failed user update: ${err.message}`,
      status: 'failed',
      metadata: { reason: err.message, statusCode: err.statusCode || 500 },
      req,
    });
    next(err);
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  updateUser,
};
