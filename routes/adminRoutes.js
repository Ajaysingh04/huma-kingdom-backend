import express from 'express';
import userController from '../controllers/userController.js';
import couponController from '../controllers/couponController.js';
import foodController from '../controllers/foodController.js';
import orderController from '../controllers/orderController.js';
import restaurantController from '../controllers/restaurantController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// Require Admin privileges for all /api/admin/* routes
router.use([languageMiddleware, tokenMiddleware, roleMiddleware('admin')]);

// User management aliases
router.put('/users/:userId/role', userController.updateUserRole);
router.put('/users/:userId/toggle-active', userController.toggleUserStatus);
router.put('/users/:userId/toggle-online', userController.toggleUserOnline);
router.put('/users/:userId/kyc', userController.updateKycStatus);
router.put('/users/:userId/kyc-doc', userController.verifyKycDocument);
router.get('/users', userController.getAllUsers);

// Coupon management aliases
router.post('/coupons', couponController.createCoupon);
router.delete('/coupons/:id', couponController.deleteCoupon);
router.get('/coupons', couponController.getCoupons);

// Categories
router.get('/categories', foodController.getAllCategoriesAdmin);
router.post('/categories', foodController.createCategory);
router.put('/categories/:id', foodController.updateCategory);
router.put('/categories/:id/toggle-active', foodController.toggleCategoryActive);
router.delete('/categories/:id', foodController.deleteCategory);

// Orders
router.get('/orders/all', orderController.getAllOrders);

// Restaurants
router.post('/restaurants', restaurantController.createRestaurant);
router.put('/restaurants/:id', restaurantController.updateRestaurant);
router.delete('/restaurants/:id', restaurantController.deleteRestaurant);

export default router;
