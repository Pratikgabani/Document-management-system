const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES_BY_EXTENSION = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg', 'image/pjpeg'],
  '.jpeg': ['image/jpeg', 'image/pjpeg'],
};

const PREVIEWABLE_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.docx',
  '.xlsx',
  '.xls',
]);
const IMAGE_RESOURCE_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg']);

const getCloudinaryResourceType = (extWithDot) =>
  IMAGE_RESOURCE_EXTENSIONS.has(String(extWithDot || '').toLowerCase()) ? 'image' : 'raw';

/**
 * Validates that both file extension and MIME type are permitted and match.
 */
const validateFileType = (originalName, mimeType) => {
  if (!originalName || typeof originalName !== 'string') {
    return { valid: false, reason: 'Original filename is missing' };
  }

  const ext = path.extname(originalName).toLowerCase();
  const allowedMimes = ALLOWED_MIME_TYPES_BY_EXTENSION[ext];

  if (!allowedMimes) {
    return {
      valid: false,
      reason: `Unsupported file extension "${ext || 'none'}". Allowed formats: PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG`,
    };
  }

  const normalizedMime = (mimeType || '').toLowerCase().trim();
  if (!allowedMimes.includes(normalizedMime)) {
    return {
      valid: false,
      reason: `File MIME type "${normalizedMime || 'unknown'}" does not match the "${ext}" extension`,
    };
  }

  return {
    valid: true,
    extension: ext.replace('.', '').toUpperCase(),
    extWithDot: ext,
    mimeType: normalizedMime,
  };
};

/**
 * Computes a SHA-256 hex checksum from a file on disk using streaming.
 */
const computeFileChecksum = (filePath) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', (err) => reject(err));
  });

/**
 * Removes temporary upload files safely without throwing on ENOENT.
 */
const cleanupTempFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(`Failed to remove temp file ${filePath}:`, err.message);
    }
  }
};

/**
 * Strips ASCII control characters and trims whitespace from text inputs.
 */
const sanitizeText = (value) => {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
};

/**
 * Sanitizes original filename for metadata display and Content-Disposition headers.
 */
const sanitizeOriginalFileName = (originalName) => {
  const base = path.basename(String(originalName || 'document'));
  return base.replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '_').trim() || 'document';
};

/**
 * Escapes special RegExp characters for safe MongoDB regex search queries.
 */
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isPreviewableFile = (originalFileName, fileType = '') => {
  const ext = path.extname(String(originalFileName || '')).toLowerCase();
  if (ext) {
    return PREVIEWABLE_EXTENSIONS.has(ext);
  }
  const normalizedType = String(fileType || '').trim().toLowerCase();
  return normalizedType ? PREVIEWABLE_EXTENSIONS.has(`.${normalizedType}`) : false;
};

module.exports = {
  MAX_FILE_SIZE_BYTES,
  ALLOWED_MIME_TYPES_BY_EXTENSION,
  PREVIEWABLE_EXTENSIONS,
  getCloudinaryResourceType,
  validateFileType,
  computeFileChecksum,
  cleanupTempFile,
  sanitizeText,
  sanitizeOriginalFileName,
  escapeRegex,
  isPreviewableFile,
};
