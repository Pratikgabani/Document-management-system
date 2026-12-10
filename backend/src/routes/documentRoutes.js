const express = require('express');
const documentController = require('../controllers/documentController');
const upload = require('../middleware/uploadMiddleware');
const {
  authenticate,
  authenticatePreview,
  authorizeRoles,
} = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, authorizeRoles('admin', 'user'), upload.single('file'), documentController.uploadDocument);
router.get('/', authenticate, authorizeRoles('admin', 'user'), documentController.getDocuments);
router.get('/my', authenticate, authorizeRoles('admin', 'user'), documentController.getMyDocuments);
router.get('/:id', authenticate, authorizeRoles('admin', 'user'), documentController.getDocumentById);
router.get('/:id/download', authenticate, authorizeRoles('admin', 'user'), documentController.downloadDocument);
router.get('/:id/preview', authenticatePreview, authorizeRoles('admin', 'user'), documentController.previewDocument);
router.delete('/:id', authenticate, authorizeRoles('admin', 'user'), documentController.deleteDocument);

module.exports = router;
