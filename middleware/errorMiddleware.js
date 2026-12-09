import CONSTANTS from '../constants/constants.js';

export const notFound = (req, res, next) => {
  const error = new Error(`Resource Not Found - ${req.originalUrl}`);
  res.status(CONSTANTS.NOT_FOUND_STATUS_CODE);
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? CONSTANTS.SOMETHING_WENT_WRONG_STATUS_CODE : res.statusCode;
  res.status(statusCode).json({
    error: CONSTANTS.SOMETHING_WENT_WRONG_TYPE,
    message: err.message,
    errorMessage: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
};

export default {
  notFound,
  errorHandler
};
