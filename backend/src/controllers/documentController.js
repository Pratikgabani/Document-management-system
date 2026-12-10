const documentService = require('../services/documentService');
const auditService = require('../services/auditService');
const { sanitizeOriginalFileName, sanitizeText } = require('../utils/fileValidation');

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

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'DOCUMENT_UPLOAD',
      entityType: 'document',
      entityId: document._id,
      entityName: document.name,
      description: `Uploaded document "${document.name}" (${document.fileType})`,
      status: 'success',
      metadata: {
        fileType: document.fileType,
        fileSize: document.fileSize,
        originalFileName: document.originalFileName,
        categoryId: document.category ? document.category._id : null,
        categoryName: document.category ? document.category.name : null,
      },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: document,
    });
  } catch (err) {
    const attemptedName =
      (req.body && sanitizeText(req.body.name)) ||
      (req.file && sanitizeOriginalFileName(req.file.originalname)) ||
      'Unnamed document';

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'DOCUMENT_UPLOAD',
      entityType: 'document',
      entityName: attemptedName,
      description: `Failed document upload for "${attemptedName}": ${err.message}`,
      status: 'failed',
      metadata: {
        reason: err.message,
        statusCode: err.statusCode || 500,
        originalFileName: req.file ? sanitizeOriginalFileName(req.file.originalname) : undefined,
        fileSize: req.file ? req.file.size : undefined,
      },
      req,
    });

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

const getMyDocuments = async (req, res, next) => {
  try {
    const result = await documentService.listDocuments(req.query, {
      ownerId: req.user._id,
    });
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

    if (!inline) {
      await auditService.recordAuditEvent({
        actor: req.user,
        action: 'DOCUMENT_DOWNLOAD',
        entityType: 'document',
        entityId: fileData.documentId,
        entityName: fileData.documentName,
        description: `Downloaded document "${fileData.documentName}" (${fileData.fileType})`,
        status: 'success',
        metadata: {
          fileType: fileData.fileType,
          fileSize: fileData.fileSize,
          originalFileName: fileData.originalFileName,
        },
        req,
      });
    }

    fileData.stream.pipe(res);
  } catch (err) {
    if (!inline) {
      await auditService.recordAuditEvent({
        actor: req.user,
        action: 'DOCUMENT_DOWNLOAD',
        entityType: 'document',
        entityId: req.params.id,
        description: `Failed document download: ${err.message}`,
        status: 'failed',
        metadata: {
          reason: err.message,
          statusCode: err.statusCode || 500,
        },
        req,
      });
    }
    next(err);
  }
};

const downloadDocument = streamDocument(false);

const previewDocument = async (req, res, next) => {
  if (req.query.format === 'json') {
    try {
      const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
        .split(',')[0]
        .trim();
      const protocol = forwardedProto || req.protocol;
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
    const snapshot = result._auditSnapshot || {};

    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'DOCUMENT_DELETE',
      entityType: 'document',
      entityId: result.deletedId,
      entityName: result.name,
      description: `Deleted document "${result.name}"`,
      status: 'success',
      metadata: {
        fileType: snapshot.fileType,
        fileSize: snapshot.fileSize,
        originalFileName: snapshot.originalFileName,
        cloudStatus: result.cloudStatus,
      },
      req,
    });

    res.status(200).json({
      success: true,
      message: `Document "${result.name}" deleted successfully`,
      data: result,
    });
  } catch (err) {
    const snapshot = err._auditSnapshot || {};
    await auditService.recordAuditEvent({
      actor: req.user,
      action: 'DOCUMENT_DELETE',
      entityType: 'document',
      entityId: req.params.id,
      entityName: snapshot.name || '',
      description: `Failed document deletion${snapshot.name ? ` for "${snapshot.name}"` : ''}: ${err.message}`,
      status: 'failed',
      metadata: {
        reason: err.message,
        statusCode: err.statusCode || 500,
        originalFileName: snapshot.originalFileName,
      },
      req,
    });
    next(err);
  }
};

module.exports = {
  uploadDocument,
  getDocuments,
  getMyDocuments,
  getDocumentById,
  downloadDocument,
  previewDocument,
  deleteDocument,
};
