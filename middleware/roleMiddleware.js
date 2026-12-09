import CONSTANTS from '../constants/constants.js';

export const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.role || res.locals?.userData?.role;

    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(CONSTANTS.FORBIDDEN_STATUS_CODE).json({
        error: CONSTANTS.FORBIDDEN_TYPE_ERROR,
        message: `Forbidden: Access restricted to [${allowedRoles.join(', ')}] roles. Your role is '${userRole || 'unauthenticated'}'.`,
        code: 'FORBIDDEN'
      });
    }

    next();
  };
};

export const restrictTo = roleMiddleware;
export default roleMiddleware;
