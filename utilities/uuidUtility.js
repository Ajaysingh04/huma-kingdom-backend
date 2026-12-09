import crypto from 'crypto';

export const generateUUID = (prefix = '') => {
  const randomHex = crypto.randomBytes(8).toString('hex');
  const timestamp = Date.now().toString(36);
  return prefix ? `${prefix}_${timestamp}_${randomHex}` : `${timestamp}_${randomHex}`;
};

export const UUID = (seed) => {
  return {
    uuid: () => generateUUID(seed ? `u${seed}` : 'u')
  };
};

export const generateOtp = (length = 6) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
};

export default {
  generateUUID,
  UUID,
  generateOtp
};
