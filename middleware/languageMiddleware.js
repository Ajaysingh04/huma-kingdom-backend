export const languageMiddleware = (req, res, next) => {
  try {
    const rawLang = req.headers['accept-language'] || req.query.lang || req.body?.lang || 'en';
    const primaryLang = String(rawLang).split(',')[0].split('-')[0].split(';')[0].trim().toLowerCase();
    // Only supported languages in this project are 'en' and 'hi'
    res.locals.language = primaryLang === 'hi' ? 'hi' : 'en';
  } catch (error) {
    res.locals.language = 'en';
  }
  next();
};

export default languageMiddleware;
