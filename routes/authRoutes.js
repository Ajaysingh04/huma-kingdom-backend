import express from 'express';
import passport from 'passport';
import authController from '../controllers/authController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';

const router = express.Router();

// Registration & Credentials Flows
router.post('/signup', [languageMiddleware], authController.signup);
router.post('/otp/verify', [languageMiddleware], authController.verifyOtp);
router.post('/verify-otp', [languageMiddleware], authController.verifyOtp);
router.post('/verify', [languageMiddleware], authController.verifyOtp); // Alias for verify
router.post('/otp/resend', [languageMiddleware], authController.resendOtp);
router.post('/resend-otp', [languageMiddleware], authController.resendOtp);
router.post('/login', [languageMiddleware], authController.login);
router.post('/refresh', [languageMiddleware], authController.refresh);
router.post('/logout', [languageMiddleware, tokenMiddleware], authController.logout);
router.post('/clerk-sync', [languageMiddleware], authController.clerkSync);

// Password Recovery
router.post('/forgot-password', [languageMiddleware], authController.forgotPassword);
router.post('/reset-password', [languageMiddleware], authController.resetPassword);

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: '/login-failed' }),
  (req, res) => {
    res.redirect('/api/auth/google/success');
  }
);
router.get('/google/success', [languageMiddleware], authController.googleSuccess);

router.get('/login-failed', (req, res) => {
  res.status(401).json({ message: 'Google authentication failed. Please try again.' });
});

export default router;
