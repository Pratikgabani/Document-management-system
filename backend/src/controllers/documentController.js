const documentService = require('../services/documentService');

const buildContentDisposition = (disposition, fileName) => {
  const safeAscii = String(fileName || 'document').replace(/[^\x20-\x7E]|["\\]/g, '_');
  const encoded = encodeURIComponent(String(fileName || 'document'));
  return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
};

const uploadDocument = async (req, res, next) => {
  try {
    const document = await documentService.createDocument({
      body: req.body || {},
      file: req.file,
      fileValidation: req.fileValidation,
      user: req.user,
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: document,
    });
  } catch (err) {
    next(err);
  }
};

const getDocuments = async (req, res, next) => {
  try {
    const result = await documentService.listDocuments(req.query);
    res.status(200).json({
      success: true,
      data: result.documents,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
};

const getDocumentById = async (req, res, next) => {
  try {
    const document = await documentService.getDocumentById(req.params.id);
    res.status(200).json({
      success: true,
      data: document,
    });
  } catch (err) {
    next(err);
  }
};

const streamDocument = (inline) => async (req, res, next) => {
  try {
    const fileData = await documentService.getDocumentFileStream(req.params.id, { inline });

    res.setHeader('Content-Type', fileData.mimeType);
    res.setHeader(
      'Content-Disposition',
      buildContentDisposition(fileData.disposition, fileData.originalFileName)
    );
    res.setHeader('Cache-Control', 'private, no-store');

    if (fileData.contentLength) {
      res.setHeader('Content-Length', fileData.contentLength);
    }

    fileData.stream.on('error', (streamErr) => {
      if (!res.headersSent) {
        next(streamErr);
      } else {
        res.destroy(streamErr);
      }
    });

    fileData.stream.pipe(res);
  } catch (err) {
    next(err);
  }
};

const downloadDocument = streamDocument(false);

const previewDocument = async (req, res, next) => {
  if (req.query.format === 'json') {
    try {
      const protocol = req.headers['x-forwarded-proto'] || req.protocol;
      const baseApiUrl = `${protocol}://${req.get('host')}/api`;
      const metadata = await documentService.getDocumentPreviewMetadata(
        req.params.id,
        req.user,
        baseApiUrl
      );
      return res.status(200).json({
        success: true,
        data: metadata,
      });
    } catch (err) {
      return next(err);
    }
  }

  return streamDocument(true)(req, res, next);
};

const deleteDocument = async (req, res, next) => {
  try {
    const result = await documentService.deleteDocument(req.params.id, req.user);
    res.status(200).json({
      success: true,
      message: `Document "${result.name}" deleted successfully`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  getDocumentById,
  downloadDocument,
  previewDocument,
  deleteDocument,
};
