import express from 'express';
import foodController from '../controllers/foodController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import upload, { uploadToCloudinary } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Categories
router.get('/categories', [languageMiddleware], foodController.getCategories);
router.post(
  '/categories',
  [languageMiddleware, tokenMiddleware, roleMiddleware('admin')],
  foodController.createCategory
);

// Foods
router.get('/', [languageMiddleware], foodController.getFoods);
router.get('/restaurant/:restaurantId', [languageMiddleware], foodController.getRestaurantMenu);
router.post(
  '/',
  [
    languageMiddleware,
    tokenMiddleware,
    roleMiddleware('admin'),
    upload.single('image'),
    uploadToCloudinary
  ],
  foodController.createFood
);

router.put(
  '/:id',
  [
    languageMiddleware,
    tokenMiddleware,
    roleMiddleware('admin'),
    upload.single('image'),
    uploadToCloudinary
  ],
  foodController.updateFood
);

router.delete(
  '/:id',
  [languageMiddleware, tokenMiddleware, roleMiddleware('admin')],
  foodController.deleteFood
);

export default router;
