const crypto = require('crypto');
const { Readable } = require('stream');
const { cloudinary } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');

const DEFAULT_RESOURCE_TYPE = 'raw';
const DEFAULT_DELIVERY_TYPE = 'authenticated';

/**
 * Uploads a temporary file to Cloudinary as an authenticated raw asset.
 * Never uses the user-provided filename as the storage public_id.
 */
const uploadDocumentAsset = async (filePath, { extWithDot, originalFileName }) => {
  const uniqueId = `dms/${crypto.randomUUID()}${extWithDot}`;

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      resource_type: DEFAULT_RESOURCE_TYPE,
      type: DEFAULT_DELIVERY_TYPE,
      public_id: uniqueId,
      use_filename: false,
      unique_filename: false,
      overwrite: false,
      context: {
        original_filename: originalFileName,
      },
    });

    if (!result || !result.public_id || !result.asset_id) {
      throw new ApiError(502, 'Cloudinary did not return valid asset metadata');
    }

    return {
      cloudinaryPublicId: result.public_id,
      cloudinaryAssetId: result.asset_id,
      cloudinaryResourceType: result.resource_type || DEFAULT_RESOURCE_TYPE,
      cloudinaryDeliveryType: result.type || DEFAULT_DELIVERY_TYPE,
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
}) => {
  const expiresAt = Math.floor(Date.now() / 1000) + 120; // 2-minute short-lived signed URL

  const signedDownloadUrl = cloudinary.utils.private_download_url(cloudinaryPublicId, '', {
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
