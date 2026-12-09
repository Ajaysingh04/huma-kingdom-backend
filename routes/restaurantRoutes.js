import express from 'express';
import restaurantController from '../controllers/restaurantController.js';
import foodController from '../controllers/foodController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import upload, { uploadToCloudinary } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Public Routes
router.get('/', [languageMiddleware], restaurantController.getRestaurants);
router.get('/:id', [languageMiddleware], restaurantController.getRestaurantById);
router.get('/:restaurantId/menu', [languageMiddleware], foodController.getRestaurantMenu);

// Admin Management Routes
router.post(
  '/',
  [
    languageMiddleware,
    tokenMiddleware,
    roleMiddleware('admin'),
    upload.single('banner'),
    uploadToCloudinary
  ],
  restaurantController.createRestaurant
);

router.put(
  '/:id',
  [
    languageMiddleware,
    tokenMiddleware,
    roleMiddleware('admin'),
    upload.single('banner'),
    uploadToCloudinary
  ],
  restaurantController.updateRestaurant
);

router.delete(
  '/:id',
  [languageMiddleware, tokenMiddleware, roleMiddleware('admin')],
  restaurantController.deleteRestaurant
);

export default router;
