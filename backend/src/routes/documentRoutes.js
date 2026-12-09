const express = require('express');
const documentController = require('../controllers/documentController');
const upload = require('../middleware/uploadMiddleware');
const { authenticate, authenticatePreview } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, upload.single('file'), documentController.uploadDocument);
router.get('/', authenticate, documentController.getDocuments);
router.get('/:id', authenticate, documentController.getDocumentById);
router.get('/:id/download', authenticate, documentController.downloadDocument);
router.get('/:id/preview', authenticatePreview, documentController.previewDocument);
router.delete('/:id', authenticate, documentController.deleteDocument);

module.exports = router;
