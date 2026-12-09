const multer = require('multer');
const { cleanupTempFile } = require('../utils/fileValidation');

/**
 * 404 Not Found middleware for unmatched routes.
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Centralized Express error-handling middleware.
 * Ensures temporary Multer files are cleaned up and translates common errors into clean JSON.
 */
const errorHandler = async (err, req, res, next) => {
  if (req.file && req.file.path) {
    await cleanupTempFile(req.file.path);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || undefined;

  if (err instanceof multer.MulterError) {
    statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File size exceeds the maximum allowed limit of 10 MB';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Upload the file under the "file" field name.';
    } else {
      message = `Upload error: ${err.message}`;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for "${err.path}"`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const errors = Object.values(err.errors).map((e) => e.message);
    message = errors[0] || 'Validation failed';
    details = errors;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    if (duplicateFields.includes('checksum')) {
      message = 'Duplicate document detected: an identical file already exists in the system';
    } else if (duplicateFields.includes('email')) {
      message = 'An account with this email already exists';
    } else if (duplicateFields.includes('name')) {
      message = 'A record with this name already exists';
    } else {
      message = 'Duplicate value violates unique constraint';
    }
  }

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details && { details }),
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
};

module.exports = { notFoundHandler, errorHandler };
