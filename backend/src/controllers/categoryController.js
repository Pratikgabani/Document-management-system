const categoryService = require('../services/categoryService');
const auditService = require('../services/auditService');
const { sanitizeText } = require('../utils/fileValidation');

const getCategories = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories();
    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const category = await categoryService.createCategory(req.body || {});

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'CATEGORY_CREATE',
      entityType: 'category',
      entityId: category._id,
      entityName: category.name,
      description: `Created category "${category.name}"`,
      status: 'success',
      metadata: {
        descriptionLength: (category.description || '').length,
      },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (err) {
    const attemptedName = (req.body && sanitizeText(req.body.name)) || '';
    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'CATEGORY_CREATE',
      entityType: 'category',
      entityName: attemptedName,
      description: `Failed category creation${attemptedName ? ` for "${attemptedName}"` : ''}: ${err.message}`,
      status: 'failed',
      metadata: { reason: err.message, statusCode: err.statusCode || 500 },
      req,
    });
    next(err);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const category = await categoryService.updateCategory(req.params.id, req.body || {});
    const meta = category._auditMeta || {};

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'CATEGORY_UPDATE',
      entityType: 'category',
      entityId: category._id,
      entityName: category.name,
      description: `Updated category "${category.name}"`,
      status: 'success',
      metadata: {
        previousName: meta.previousName,
        newName: category.name,
      },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (err) {
    const snapshot = err._auditSnapshot || {};
    const attemptedName = (req.body && sanitizeText(req.body.name)) || snapshot.name || '';
    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'CATEGORY_UPDATE',
      entityType: 'category',
      entityId: req.params.id,
      entityName: attemptedName,
      description: `Failed category update: ${err.message}`,
      status: 'failed',
      metadata: { reason: err.message, statusCode: err.statusCode || 500 },
      req,
    });
    next(err);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const result = await categoryService.deleteCategory(req.params.id);

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'CATEGORY_DELETE',
      entityType: 'category',
      entityId: result.deletedId,
      entityName: result.name,
      description: `Deleted category "${result.name}"`,
      status: 'success',
      req,
    });

    res.status(200).json({
      success: true,
      message: `Category "${result.name}" deleted successfully`,
      data: result,
    });
  } catch (err) {
    const snapshot = err._auditSnapshot || {};
    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'CATEGORY_DELETE',
      entityType: 'category',
      entityId: req.params.id,
      entityName: snapshot.name || '',
      description: `Failed category deletion${snapshot.name ? ` for "${snapshot.name}"` : ''}: ${err.message}`,
      status: 'failed',
      metadata: {
        reason: err.message,
        statusCode: err.statusCode || 500,
        assignedCount: snapshot.assignedCount,
      },
      req,
    });
    next(err);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
