import CONSTANTS from '../constants/constants.js';

export const notFound = (req, res, next) => {
  const error = new Error(`Resource Not Found - ${req.originalUrl}`);
  res.status(CONSTANTS.NOT_FOUND_STATUS_CODE);
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const statusCode =
    err.status || err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : CONSTANTS.SOMETHING_WENT_WRONG_STATUS_CODE);
  res.status(statusCode).json({
    error: CONSTANTS.SOMETHING_WENT_WRONG_TYPE,
    message: err.message || 'Something went wrong',
    errorMessage: err.message || 'Something went wrong',
    code: err.code || 'SERVER_ERROR',
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
  });
};

export default {
  notFound,
  errorHandler
};
