import express from 'express';
import couponController from '../controllers/couponController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/', [languageMiddleware], couponController.getCoupons);
router.post('/validate', [languageMiddleware, tokenMiddleware], couponController.validateCoupon);

// Admin Operations
router.post('/', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], couponController.createCoupon);
router.delete('/:id', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], couponController.deleteCoupon);

export default router;
