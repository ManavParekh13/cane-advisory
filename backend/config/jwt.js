// JWT settings in one place. In production (or on Vercel) a missing JWT_SECRET is a
// fatal misconfiguration: falling back to a value that is public in this repo would let
// anyone forge login tokens. Local development keeps a dev-only fallback so the
// zero-config embedded-DB mode still works.
const DEV_FALLBACK_SECRET = 'cane-advisory-dev-only-insecure-secret';

const isProductionLike = () => process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (isProductionLike()) {
    throw new Error('JWT_SECRET is not set. Set it in the hosting dashboard before deploying.');
  }
  return DEV_FALLBACK_SECRET;
};

const getJwtExpire = () => process.env.JWT_EXPIRE || '7d';

module.exports = { getJwtSecret, getJwtExpire };
