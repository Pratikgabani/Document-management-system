const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Document = require('../models/Document');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { getJwtSecret } = require('../config/auth');
const {
  cleanupTempFile,
  computeFileChecksum,
  escapeRegex,
  isPreviewableFile,
  sanitizeOriginalFileName,
  sanitizeText,
  validateFileType,
} = require('../utils/fileValidation');
const {
  deleteDocumentAsset,
  fetchDocumentStream,
  uploadDocumentAsset,
} = require('./cloudinaryService');

/**
 * Strips internal Cloudinary storage identifiers before sending document data to clients.
 */
const toDocumentDTO = (doc) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    _id: obj._id,
    name: obj.name,
    originalFileName: obj.originalFileName,
    fileType: obj.fileType,
    mimeType: obj.mimeType,
    fileSize: obj.fileSize,
    category: obj.category
      ? {
          _id: obj.category._id || obj.category,
          name: obj.category.name || undefined,
        }
      : null,
    description: obj.description || '',
    uploadedBy: obj.uploadedBy
      ? {
          _id: obj.uploadedBy._id || obj.uploadedBy,
          name: obj.uploadedBy.name || 'Unknown User',
          email: obj.uploadedBy.email || undefined,
        }
      : null,
    uploadedAt: obj.uploadedAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    checksum: obj.checksum,
    previewable: isPreviewableFile(obj.originalFileName, obj.fileType),
  };
};

/**
 * Handles the complete document upload workflow:
 * validation -> SHA-256 checksum -> duplicate check -> Cloudinary upload -> MongoDB save -> temp cleanup.
 */
const createDocument = async ({ body, file, fileValidation, user }) => {
  if (!file) {
    throw new ApiError(400, 'Document file is required');
  }
  if (!user || !user._id) {
    throw new ApiError(401, 'Authenticated user is required to upload documents');
  }

  let uploadedCloudinaryAsset = null;

  try {
    const cleanName = sanitizeText(body.name);
    const cleanDescription = sanitizeText(body.description);
    const categoryId = sanitizeText(body.category);

    if (!cleanName) {
      throw new ApiError(400, 'Document name is required');
    }
    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      throw new ApiError(400, 'A valid category ID is required');
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      throw new ApiError(404, 'Selected category does not exist');
    }

    const validation =
      fileValidation || validateFileType(file.originalname, file.mimetype);
    if (!validation.valid) {
      throw new ApiError(400, validation.reason);
    }

    const checksum = await computeFileChecksum(file.path);

    const existingDuplicate = await Document.findOne({ checksum }).select('_id name');
    if (existingDuplicate) {
      throw new ApiError(
        409,
        `Duplicate file detected: "${existingDuplicate.name}" has the exact same file content`
      );
    }

    const originalFileName = sanitizeOriginalFileName(file.originalname);

    uploadedCloudinaryAsset = await uploadDocumentAsset(file.path, {
      extWithDot: validation.extWithDot,
      originalFileName,
    });

    try {
      const created = await Document.create({
        name: cleanName,
        originalFileName,
        fileType: validation.extension,
        mimeType: validation.mimeType,
        fileSize: file.size,
        category: category._id,
        description: cleanDescription,
        uploadedBy: user._id,
        uploadedAt: new Date(),
        checksum,
        cloudinaryPublicId: uploadedCloudinaryAsset.cloudinaryPublicId,
        cloudinaryAssetId: uploadedCloudinaryAsset.cloudinaryAssetId,
        cloudinaryResourceType: uploadedCloudinaryAsset.cloudinaryResourceType,
        cloudinaryDeliveryType: uploadedCloudinaryAsset.cloudinaryDeliveryType,
        cloudinaryFormat: uploadedCloudinaryAsset.cloudinaryFormat || '',
        secureUrl: uploadedCloudinaryAsset.secureUrl,
      });

      const populated = await Document.findById(created._id)
        .populate('category', 'name')
        .populate('uploadedBy', 'name email');
      return toDocumentDTO(populated);
    } catch (dbErr) {
      // Compensating cleanup: remove orphaned Cloudinary asset if MongoDB persistence fails
      if (uploadedCloudinaryAsset) {
        try {
          await deleteDocumentAsset(uploadedCloudinaryAsset);
        } catch (cleanupErr) {
          console.error(
            'Critical: Failed to rollback Cloudinary asset after DB insert failure:',
            uploadedCloudinaryAsset.cloudinaryPublicId,
            cleanupErr.message
          );
        }
      }
      throw dbErr;
    }
  } finally {
    await cleanupTempFile(file.path);
  }
};

/**
 * Lists documents using MongoDB search, category filtering, sorting, and pagination.
 * When `ownerId` is provided, strictly scopes results to the authenticated user regardless of query parameters.
 */
const listDocuments = async (queryParams = {}, { ownerId = null } = {}) => {
  const {
    search = '',
    category = '',
    fileType = '',
    uploadedBy = '',
    sortBy = 'uploadedAt',
    order = 'desc',
    page = '1',
    limit = '10',
  } = queryParams;

  const filter = {};
  let enforcedOwnerObjectId = null;

  if (ownerId !== null && ownerId !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(ownerId)) {
      throw new ApiError(401, 'Authenticated user identity is invalid');
    }
    enforcedOwnerObjectId = new mongoose.Types.ObjectId(ownerId);
    filter.uploadedBy = enforcedOwnerObjectId;
  }

  const trimmedSearch = sanitizeText(search);
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    let matchingUserIds = [];
    if (!enforcedOwnerObjectId) {
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      }).select('_id');
      matchingUserIds = matchingUsers.map((u) => u._id);
    }

    filter.$or = [
      { name: regex },
      { description: regex },
      { originalFileName: regex },
      ...(matchingUserIds.length > 0 ? [{ uploadedBy: { $in: matchingUserIds } }] : []),
    ];
  }

  const trimmedCategory = sanitizeText(category);
  if (trimmedCategory) {
    if (!mongoose.Types.ObjectId.isValid(trimmedCategory)) {
      throw new ApiError(400, 'Invalid category filter ID');
    }
    filter.category = new mongoose.Types.ObjectId(trimmedCategory);
  }

  const trimmedFileType = sanitizeText(fileType).toUpperCase();
  if (trimmedFileType) {
    filter.fileType = trimmedFileType;
  }

  if (!enforcedOwnerObjectId) {
    const trimmedUploader = sanitizeText(uploadedBy);
    if (trimmedUploader) {
      if (!mongoose.Types.ObjectId.isValid(trimmedUploader)) {
        throw new ApiError(400, 'Invalid uploader filter ID');
      }
      filter.uploadedBy = new mongoose.Types.ObjectId(trimmedUploader);
    }
  }

  const allowedSortFields = new Set(['uploadedAt', 'name', 'fileSize']);
  const safeSortBy = allowedSortFields.has(sortBy) ? sortBy : 'uploadedAt';
  const safeOrder = String(order).toLowerCase() === 'asc' ? 1 : -1;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (parsedPage - 1) * parsedLimit;

  const [documents, totalRecords] = await Promise.all([
    Document.find(filter)
      .populate('category', 'name')
      .populate('uploadedBy', 'name email')
      .sort({ [safeSortBy]: safeOrder, _id: safeOrder })
      .skip(skip)
      .limit(parsedLimit),
    Document.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalRecords / parsedLimit));

  return {
    documents: documents.map(toDocumentDTO),
    pagination: {
      totalRecords,
      totalPages,
      currentPage: parsedPage,
      limit: parsedLimit,
      hasNextPage: parsedPage < totalPages,
      hasPrevPage: parsedPage > 1,
    },
  };
};

/**
 * Retrieves sanitized metadata for a single document.
 */
const getDocumentById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid document ID');
  }

  const doc = await Document.findById(id)
    .populate('category', 'name')
    .populate('uploadedBy', 'name email');
  if (!doc) {
    throw new ApiError(404, 'Document not found');
  }

  return toDocumentDTO(doc);
};

/**
 * Fetches a secure stream from Cloudinary for download or inline preview.
 */
const getDocumentFileStream = async (id, { inline = false } = {}) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid document ID');
  }

  const doc = await Document.findById(id);
  if (!doc) {
    throw new ApiError(404, 'Document not found');
  }

  if (inline && !isPreviewableFile(doc.originalFileName, doc.fileType)) {
    throw new ApiError(
      400,
      `Inline preview is not supported for ${doc.fileType} files. Please download the document instead.`
    );
  }

  const { stream, contentLength } = await fetchDocumentStream({
    cloudinaryPublicId: doc.cloudinaryPublicId,
    cloudinaryResourceType: doc.cloudinaryResourceType,
    cloudinaryDeliveryType: doc.cloudinaryDeliveryType,
    cloudinaryFormat: doc.cloudinaryFormat,
    fileType: doc.fileType,
    originalFileName: doc.originalFileName,
  });

  return {
    stream,
    contentLength,
    documentId: doc._id,
    documentName: doc.name,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    mimeType: doc.mimeType || 'application/octet-stream',
    originalFileName: doc.originalFileName,
    disposition: inline ? 'inline' : 'attachment',
  };
};

/**
 * Deletes a document's Cloudinary asset first, then removes the MongoDB record.
 * Admins can delete any document; regular users can only delete their own documents.
 */
const deleteDocument = async (id, user) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid document ID');
  }

  const doc = await Document.findById(id);
  if (!doc) {
    throw new ApiError(404, 'Document not found');
  }

  const docSnapshot = {
    _id: doc._id,
    name: doc.name,
    originalFileName: doc.originalFileName,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
  };

  const isAdmin = user && user.role === 'admin';
  const isOwner = user && doc.uploadedBy && doc.uploadedBy.toString() === user._id.toString();
  if (!isAdmin && !isOwner) {
    const err = new ApiError(403, 'You are only authorized to delete documents you uploaded');
    err._auditSnapshot = docSnapshot;
    throw err;
  }

  let cloudResult;
  try {
    cloudResult = await deleteDocumentAsset({
      cloudinaryPublicId: doc.cloudinaryPublicId,
      cloudinaryResourceType: doc.cloudinaryResourceType,
      cloudinaryDeliveryType: doc.cloudinaryDeliveryType,
    });
  } catch (cloudErr) {
    cloudErr._auditSnapshot = docSnapshot;
    throw cloudErr;
  }

  await Document.deleteOne({ _id: doc._id });

  const result = {
    deletedId: doc._id,
    name: doc.name,
    cloudStatus: cloudResult.status,
  };
  Object.defineProperty(result, '_auditSnapshot', {
    value: docSnapshot,
    enumerable: false,
  });
  return result;
};

const resolvePreviewMode = (extUpper, previewable) => {
  if (!previewable) return 'unsupported';
  if (extUpper === 'PDF') return 'pdf';
  if (extUpper === 'DOCX') return 'docx';
  if (extUpper === 'XLSX' || extUpper === 'XLS') return 'spreadsheet';
  return 'image';
};

/**
 * Generates short-lived, document-bound preview metadata and a signed preview URL
 * without exposing Cloudinary secrets or raw asset URLs.
 */
const getDocumentPreviewMetadata = async (id, user, baseApiUrl) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid document ID');
  }
  if (!user || !user._id) {
    throw new ApiError(401, 'Authentication required');
  }

  const doc = await Document.findById(id)
    .populate('category', 'name')
    .populate('uploadedBy', 'name email');
  if (!doc) {
    throw new ApiError(404, 'Document not found');
  }

  const previewable = isPreviewableFile(doc.originalFileName, doc.fileType);
  const extUpper = (doc.fileType || '').toUpperCase();
  const previewMode = resolvePreviewMode(extUpper, previewable);

  if (!previewable) {
    return {
      documentId: doc._id,
      name: doc.name,
      originalFileName: doc.originalFileName,
      fileType: doc.fileType,
      mimeType: doc.mimeType,
      fileSize: doc.fileSize,
      previewable: false,
      previewMode: 'unsupported',
      previewUrl: null,
      expiresAt: null,
      message: `In-browser preview is not supported for ${doc.fileType} files. Please download the file to view it.`,
    };
  }

  const ttlSeconds = Number(process.env.PREVIEW_TOKEN_TTL_SECONDS) || 120;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const previewToken = jwt.sign(
    {
      sub: user._id.toString(),
      docId: doc._id.toString(),
      purpose: 'document_preview',
    },
    getJwtSecret(),
    { expiresIn: ttlSeconds }
  );

  const normalizedBase = String(baseApiUrl || '/api').replace(/\/$/, '');

  return {
    documentId: doc._id,
    name: doc.name,
    originalFileName: doc.originalFileName,
    fileType: doc.fileType,
    mimeType: doc.mimeType,
    fileSize: doc.fileSize,
    previewable: true,
    previewMode,
    previewUrl: `${normalizedBase}/documents/${doc._id}/preview?pt=${encodeURIComponent(previewToken)}`,
    expiresAt,
  };
};

module.exports = {
  toDocumentDTO,
  createDocument,
  listDocuments,
  getDocumentById,
  getDocumentFileStream,
  getDocumentPreviewMetadata,
  deleteDocument,
};
