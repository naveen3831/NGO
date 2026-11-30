import jwt from 'jsonwebtoken';

export const SESSION_TTL_DAYS = 7;
export const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export const getJwtSecret = () =>
  process.env.JWT_SECRET || 'super_secret_ngo_jwt_token_key_2026_xyz';

export const generateToken = (id, sessionId = null, role = undefined) => {
  const payload = { id };
  if (sessionId) payload.sid = String(sessionId);
  if (role) payload.role = role;

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: `${SESSION_TTL_DAYS}d`,
  });
};

export const verifyToken = (token) => jwt.verify(token, getJwtSecret());

export default generateToken;
