const auditService = require('../services/auditService');

const getAuditLogs = async (req, res, next) => {
  try {
    const result = await auditService.listAuditLogs(req.query);
    res.status(200).json({
      success: true,
      data: result.logs,
      pagination: result.pagination,
      totalRecords: result.totalRecords,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAuditLogs,
};
