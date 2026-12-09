import { languageUtility } from './utilities/languageUtility.js';
import { generateAccessToken, verifyAccessToken, generateRefreshToken } from './utilities/jwtUtility.js';
import { generateUUID, generateOtp } from './utilities/uuidUtility.js';
import validators from './validators/index.js';
import { CONSTANTS, STATUS_CODES } from './constants/index.js';
import userServices from './services/userServices.js';
import restaurantServices from './services/restaurantServices.js';
import foodServices from './services/foodServices.js';
import orderServices from './services/orderServices.js';
import couponServices from './services/couponServices.js';
import reviewServices from './services/reviewServices.js';
import settingsServices from './services/settingsServices.js';
import withdrawalServices from './services/withdrawalServices.js';
import groupCartServices from './services/groupCartServices.js';
import app from './server.js';

async function runTestSuite() {
  console.log('=== STARTING AUTOMATED TEST SUITE ===');

  // 1. Language Utility Test
  const en = await languageUtility('en');
  const hi = await languageUtility('hi');
  if (!en.VALIDATION_TYPE_ERROR || !hi.VALIDATION_TYPE_ERROR) {
    throw new Error('Language utility failed');
  }
  console.log('✔ Language Utility (EN/HI) passed');

  // 2. JWT Utility Test
  const mockUser = { _id: '64a1b2c3d4e5f67890123456', email: 'test@appsica.com', role: 'user', name: 'Test' };
  const token = generateAccessToken(mockUser);
  const decoded = verifyAccessToken(token);
  if (decoded.email !== 'test@appsica.com' || decoded.role !== 'user') {
    throw new Error('JWT verification failed');
  }
  console.log('✔ JWT Token signing and verification passed');

  // 3. UUID & OTP Test
  const otp = generateOtp(6);
  if (otp.length !== 6 || isNaN(Number(otp))) {
    throw new Error('OTP generator failed');
  }
  const uuid = generateUUID('usr');
  if (!uuid.startsWith('usr_')) {
    throw new Error('UUID generator failed');
  }
  console.log('✔ OTP & UUID Generator passed');

  // 4. Validators Test
  const validSignup = await validators.signUp({ name: 'John Doe', email: 'john@example.com', password: 'password123' });
  if (validSignup.error) throw new Error('Valid signup failed validation');

  const invalidSignup = await validators.signUp({ name: '', email: 'invalid-email', password: '123' });
  if (!invalidSignup.error) throw new Error('Invalid signup passed validation unexpectedly');
  console.log('✔ Validators passed');

  // 5. Service Definitions Test
  const services = [
    { name: 'userServices', s: userServices },
    { name: 'restaurantServices', s: restaurantServices },
    { name: 'foodServices', s: foodServices },
    { name: 'orderServices', s: orderServices },
    { name: 'couponServices', s: couponServices },
    { name: 'reviewServices', s: reviewServices },
    { name: 'settingsServices', s: settingsServices },
    { name: 'withdrawalServices', s: withdrawalServices },
    { name: 'groupCartServices', s: groupCartServices }
  ];

  for (const item of services) {
    if (typeof item.s.find !== 'function' && typeof item.s.getSettings !== 'function') {
      throw new Error(`Service ${item.name} missing find/get method`);
    }
  }
  console.log('✔ All 9 Service layers verified');

  console.log('=== ALL TESTS PASSED SUCCESSFULLY! ===');
  process.exit(0);
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
