const express = require('express');
const auditLogController = require('../controllers/auditLogController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// Strictly Admin-only read access; audit logs are immutable (no create/update/delete routes)
router.use(authenticate, authorizeRoles('admin'));

router.get('/', auditLogController.getAuditLogs);

module.exports = router;
