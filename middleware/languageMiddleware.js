export const languageMiddleware = (req, res, next) => {
  try {
    const rawLang = req.headers['accept-language'] || req.query.lang || req.body?.lang || 'en';
    const primaryLang = rawLang.split(',')[0].split('-')[0].trim().toLowerCase();
    res.locals.language = primaryLang || 'en';
  } catch (error) {
    res.locals.language = 'en';
  }
  next();
};

export default languageMiddleware;
