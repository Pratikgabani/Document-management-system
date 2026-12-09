const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      'JWT_SECRET environment variable must be configured (minimum 16 characters).'
    );
  }
  return secret;
};

const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '7d';

const validateAuthConfig = () => {
  getJwtSecret();
};

module.exports = {
  getJwtSecret,
  getJwtExpiresIn,
  validateAuthConfig,
};
