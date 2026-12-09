import jwt from 'jsonwebtoken';

const getAccessSecret = () => {
  const s = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_ACCESS_SECRET (or JWT_SECRET) environment variable is required');
  return s;
};
const getRefreshSecret = () => {
  const s = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_REFRESH_SECRET (or JWT_SECRET) environment variable is required');
  return s;
};

export const generateAccessToken = (user) => {
  const id = user._id ? user._id.toString() : user.id;
  return jwt.sign(
    {
      id,
      role: user.role || 'user',
      email: user.email,
      name: user.name
    },
    getAccessSecret(),
    { expiresIn: '1d' } // 1 day access token
  );
};

export const generateRefreshToken = (user) => {
  const id = user._id ? user._id.toString() : user.id;
  return jwt.sign(
    { id },
    getRefreshSecret(),
    { expiresIn: '30d' } // 30 days refresh token
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret());
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret());
};

export const sendRefreshTokenCookie = (res, refreshToken) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  });
};

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  sendRefreshTokenCookie
};
