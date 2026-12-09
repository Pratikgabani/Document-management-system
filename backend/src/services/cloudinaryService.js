const crypto = require('crypto');
const path = require('path');
const { Readable } = require('stream');
const { cloudinary } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');
const { getCloudinaryResourceType } = require('../utils/fileValidation');

const DEFAULT_RESOURCE_TYPE = 'raw';
const DEFAULT_DELIVERY_TYPE = 'authenticated';

const isPdfRasterizationFailure = (err) => {
  const msg = String((err && err.message) || '').toLowerCase();
  return (
    msg.includes('password') ||
    msg.includes('encrypted') ||
    msg.includes('invalid pdf') ||
    msg.includes('pdf')
  );
};

/**
 * Uploads a temporary file to Cloudinary using file-type-aware resource types:
 * - PDF, PNG, JPG, JPEG -> resource_type: 'image' (with automatic 'raw' fallback for encrypted/unparseable PDFs)
 * - DOC, DOCX, XLS, XLSX -> resource_type: 'raw'
 * Always uses authenticated delivery and UUID-based public_id.
 */
const uploadDocumentAsset = async (filePath, { extWithDot, originalFileName }) => {
  const preferredResourceType = getCloudinaryResourceType(extWithDot);
  const baseUuid = crypto.randomUUID();

  const attemptUpload = async (resourceType) => {
    const publicId = resourceType === 'image' ? `dms/${baseUuid}` : `dms/${baseUuid}${extWithDot}`;
    return cloudinary.uploader.upload(filePath, {
      resource_type: resourceType,
      type: DEFAULT_DELIVERY_TYPE,
      public_id: publicId,
      use_filename: false,
      unique_filename: false,
      overwrite: false,
      context: {
        original_filename: originalFileName,
      },
    });
  };

  try {
    let result;
    try {
      result = await attemptUpload(preferredResourceType);
    } catch (uploadErr) {
      if (
        preferredResourceType === 'image' &&
        String(extWithDot).toLowerCase() === '.pdf' &&
        isPdfRasterizationFailure(uploadErr)
      ) {
        result = await attemptUpload('raw');
      } else {
        throw uploadErr;
      }
    }

    if (!result || !result.public_id || !result.asset_id) {
      throw new ApiError(502, 'Cloudinary did not return valid asset metadata');
    }

    return {
      cloudinaryPublicId: result.public_id,
      cloudinaryAssetId: result.asset_id,
      cloudinaryResourceType: result.resource_type || preferredResourceType,
      cloudinaryDeliveryType: result.type || DEFAULT_DELIVERY_TYPE,
      cloudinaryFormat: result.format || '',
      secureUrl: result.secure_url || '',
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Cloud storage upload failed: ${err.message || 'Cloudinary error'}`);
  }
};

/**
 * Generates a short-lived signed Cloudinary download URL and fetches the stream
 * on the backend so private/authenticated URLs and secrets never leave the server.
 */
const fetchDocumentStream = async ({
  cloudinaryPublicId,
  cloudinaryResourceType = DEFAULT_RESOURCE_TYPE,
  cloudinaryDeliveryType = DEFAULT_DELIVERY_TYPE,
  cloudinaryFormat = '',
  fileType = '',
  originalFileName = '',
}) => {
  const expiresAt = Math.floor(Date.now() / 1000) + 120; // 2-minute short-lived signed URL
  const derivedExt = path.extname(originalFileName || '').replace('.', '').toLowerCase();
  const format =
    cloudinaryResourceType === 'raw'
      ? ''
      : (cloudinaryFormat || fileType || derivedExt || '').toLowerCase();

  const signedDownloadUrl = cloudinary.utils.private_download_url(cloudinaryPublicId, format, {
    resource_type: cloudinaryResourceType,
    type: cloudinaryDeliveryType,
    expires_at: expiresAt,
  });

  let response;
  try {
    response = await fetch(signedDownloadUrl);
  } catch (err) {
    throw new ApiError(502, `Unable to reach cloud storage for download: ${err.message}`);
  }

  if (response.status === 404) {
    throw new ApiError(404, 'Document file could not be found in cloud storage');
  }

  if (!response.ok || !response.body) {
    throw new ApiError(
      502,
      `Cloud storage returned status ${response.status} while retrieving the document`
    );
  }

  return {
    stream: Readable.fromWeb(response.body),
    contentLength: response.headers.get('content-length'),
  };
};

/**
 * Deletes an asset from Cloudinary using its exact stored resource and delivery types.
 * Fails loudly if Cloudinary returns an error or refuses deletion so MongoDB stays consistent.
 */
const deleteDocumentAsset = async ({
  cloudinaryPublicId,
  cloudinaryResourceType = DEFAULT_RESOURCE_TYPE,
  cloudinaryDeliveryType = DEFAULT_DELIVERY_TYPE,
}) => {
  try {
    const result = await cloudinary.uploader.destroy(cloudinaryPublicId, {
      resource_type: cloudinaryResourceType,
      type: cloudinaryDeliveryType,
      invalidate: true,
    });

    const status = result && result.result;
    if (status === 'ok') {
      return { deleted: true, status };
    }

    if (status === 'not found') {
      return { deleted: false, status };
    }

    throw new ApiError(502, `Cloud storage deletion returned unexpected status: ${status || 'unknown'}`);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Cloud storage deletion failed: ${err.message || 'Cloudinary error'}`);
  }
};

module.exports = {
  uploadDocumentAsset,
  fetchDocumentStream,
  deleteDocumentAsset,
};
