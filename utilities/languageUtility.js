import enMessages from '../constants/messages/en.js';
import hiMessages from '../constants/messages/hi.js';

export const languageUtility = async (lang = 'en') => {
  const normalized = (lang || 'en').toString().toLowerCase().trim();
  if (normalized.startsWith('hi')) {
    return hiMessages;
  }
  return enMessages;
};

export default languageUtility;
