import express from 'express';
import reviewController from '../controllers/reviewController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

router.post('/', [languageMiddleware, tokenMiddleware], reviewController.addReview);
router.get('/:restaurantId', [languageMiddleware], reviewController.getReviews);
router.delete('/:id', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], reviewController.deleteReview);

export default router;
