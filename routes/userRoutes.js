import express from 'express';
import userController from '../controllers/userController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import upload, { uploadToCloudinary, uploadMultipleToCloudinary } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Admin User Management
router.get('/', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], userController.getAllUsers);
router.put('/:id/kyc', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], userController.updateKycStatus);
router.put('/:id/kyc-doc', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], userController.verifyKycDocument);
router.post('/kyc', [languageMiddleware, tokenMiddleware], userController.submitKyc);
router.put('/:id/role', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], userController.updateUserRole);
router.put('/:id/toggle-active', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], userController.toggleUserStatus);

// User Profile Operations
router.get('/profile', [languageMiddleware, tokenMiddleware], userController.getProfile);
router.put('/profile', [languageMiddleware, tokenMiddleware], userController.updateProfile);
router.delete('/profile', [languageMiddleware, tokenMiddleware], userController.deleteProfile);
router.put('/profile/password', [languageMiddleware, tokenMiddleware], userController.updatePassword);
router.put(
  '/profile/avatar',
  [languageMiddleware, tokenMiddleware, upload.single('image'), uploadToCloudinary],
  userController.updateProfilePicture
);

// Delivery Partner KYC Submission
router.post(
  '/delivery/kyc',
  [
    languageMiddleware,
    tokenMiddleware,
    upload.fields([
      { name: 'pan', maxCount: 1 },
      { name: 'aadhar', maxCount: 1 },
      { name: 'license', maxCount: 1 },
      { name: 'video', maxCount: 1 }
    ]),
    uploadMultipleToCloudinary
  ],
  userController.submitKyc
);

export default router;
