const AUTH_COOKIE_NAME = 'dms_token';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      'JWT_SECRET environment variable must be configured (minimum 16 characters).'
    );
  }
  return secret;
};

const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '1d';

const parseDurationMs = (expiresIn) => {
  const str = String(expiresIn || '1d').trim();
  const match = /^(\d+)([smhd])$/i.exec(str);
  if (!match) {
    const asNumber = Number(str);
    return Number.isFinite(asNumber) && asNumber > 0 ? asNumber * 1000 : 24 * 60 * 60 * 1000;
  }
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return value * multipliers[unit];
};

const normalizeOrigin = (value) =>
  String(value || '')
    .trim()
    .replace(/\/+$/, '');

const getAllowedOrigins = () =>
  process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map(normalizeOrigin).filter(Boolean)
    : ['http://localhost:4200'];

const getAuthCookieOptions = (req) => {
  const isProd = process.env.NODE_ENV === 'production';
  const forwardedProto = String(
    (req && req.headers && req.headers['x-forwarded-proto']) || ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isSecureRequest = isProd || Boolean(req && (req.secure || forwardedProto === 'https'));

  return {
    httpOnly: true,
    secure: isSecureRequest,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: parseDurationMs(getJwtExpiresIn()),
    path: '/',
  };
};

const getClearAuthCookieOptions = (req) => {
  const { maxAge, ...rest } = getAuthCookieOptions(req);
  return rest;
};

const validateAuthConfig = () => {
  getJwtSecret();
};

module.exports = {
  AUTH_COOKIE_NAME,
  getJwtSecret,
  getJwtExpiresIn,
  normalizeOrigin,
  getAllowedOrigins,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
  validateAuthConfig,
};
