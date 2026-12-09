/**
 * Lightweight in-memory revocation store for logged-out JWTs until their natural expiration.
 */
const revokedTokens = new Map();

const pruneExpiredTokens = () => {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [token, expSec] of revokedTokens.entries()) {
    if (expSec <= nowSec) {
      revokedTokens.delete(token);
    }
  }
};

const revokeToken = (token, expSec) => {
  if (!token) return;
  pruneExpiredTokens();
  const fallbackExp = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
  revokedTokens.set(token, expSec || fallbackExp);
};

const isTokenRevoked = (token) => {
  if (!token) return false;
  pruneExpiredTokens();
  return revokedTokens.has(token);
};

module.exports = {
  revokeToken,
  isTokenRevoked,
};
