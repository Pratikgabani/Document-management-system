const cloudinary = require('cloudinary').v2;

/**
 * Validates required Cloudinary environment variables and configures the SDK.
 * Never expose CLOUDINARY_API_SECRET to the frontend.
 */
const configureCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error(
      'Missing Cloudinary configuration. Ensure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are set.'
    );
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });

  return cloudinary;
};

/**
 * Verifies Cloudinary API connectivity during server startup.
 */
const verifyCloudinaryConnection = async () => {
  configureCloudinary();
  const result = await cloudinary.api.ping();
  if (!result || result.status !== 'ok') {
    throw new Error('Cloudinary ping failed');
  }
  console.log('Cloudinary connection verified');
  return result;
};

module.exports = { cloudinary, configureCloudinary, verifyCloudinaryConnection };
