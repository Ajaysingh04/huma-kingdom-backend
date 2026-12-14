import jwt from 'jsonwebtoken';
import userServices from '../services/userServices.js';
import CONSTANTS from '../constants/constants.js';

export const tokenMiddleware = async (req, res, next) => {
  let token = null;

  try {
    if (req.headers.authorization && /^Bearer\s/i.test(req.headers.authorization)) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(CONSTANTS.UNAUTHORIZED_STATUS_CODE).json({
        error: CONSTANTS.UNAUTHORIZED_TYPE_ERROR,
        message: 'Authentication required. No token provided.',
        code: 'NO_TOKEN'
      });
    }

    // Clean any bounding quotes from storage stringification
    token = token.replace(/^["']|["']$/g, '');

    const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
    if (!secret) {
      return res.status(CONSTANTS.SOMETHING_WENT_WRONG_STATUS_CODE).json({
        error: CONSTANTS.SOMETHING_WENT_WRONG_TYPE,
        message: 'Authentication server misconfiguration.'
      });
    }
    
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (jwtErr) {
      if (jwtErr.name === 'TokenExpiredError') {
        return res.status(CONSTANTS.UNAUTHORIZED_STATUS_CODE).json({
          error: CONSTANTS.TOKEN_EXPIRED_TYPE,
          message: 'Access token expired.',
          code: 'TOKEN_EXPIRED'
        });
      }
      return res.status(CONSTANTS.UNAUTHORIZED_STATUS_CODE).json({
        error: CONSTANTS.INVALID_TOKEN_TYPE,
        message: 'Invalid access token.',
        code: 'INVALID_TOKEN'
      });
    }

    // Find active user from database
    const userId = decoded.id || decoded._id;
    if (!userId) {
      return res.status(CONSTANTS.UNAUTHORIZED_STATUS_CODE).json({
        error: CONSTANTS.INVALID_TOKEN_TYPE,
        message: 'Invalid access token payload.',
        code: 'INVALID_TOKEN'
      });
    }

    const user = await userServices.findById(userId, { select: '-password -otp' });

    if (!user) {
      return res.status(CONSTANTS.UNAUTHORIZED_STATUS_CODE).json({
        error: CONSTANTS.NOT_FOUND_TYPE_ERROR,
        message: 'User account not found for provided token.',
        code: 'USER_NOT_FOUND'
      });
    }

    // Populate user in req and res.locals
    req.user = user;
    res.locals.userData = {
      ...user,
      uid: user._id?.toString() || user.id,
      user_id: user._id?.toString() || user.id,
      firebase: {
        sign_in_provider: user.googleId ? 'google' : (user.clerkId ? 'clerk' : 'password')
      }
    };

    next();
  } catch (error) {
    console.error('Token middleware exception:', error);
    return res.status(CONSTANTS.SOMETHING_WENT_WRONG_STATUS_CODE).json({
      error: CONSTANTS.SOMETHING_WENT_WRONG_TYPE,
      message: 'Authentication server error.'
    });
  }
};

// Aliases for compatibility
export const protect = tokenMiddleware;
export default tokenMiddleware;
