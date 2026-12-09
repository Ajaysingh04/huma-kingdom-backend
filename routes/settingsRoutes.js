import express from 'express';
import settingsController from '../controllers/settingsController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import upload, { uploadToCloudinary } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', [languageMiddleware], settingsController.getSettings);
router.put('/', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], settingsController.updateSettings);

router.post(
  '/upload',
  [languageMiddleware, tokenMiddleware, roleMiddleware('admin'), upload.single('image'), uploadToCloudinary],
  (req, res) => {
    if (req.fileUrl) {
      res.json({ url: req.fileUrl });
    } else {
      res.status(400).json({ message: 'Image upload failed' });
    }
  }
);

export default router;
