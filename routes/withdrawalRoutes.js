import express from 'express';
import withdrawalController from '../controllers/withdrawalController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// Delivery partner earnings
router.get('/my-earnings', [languageMiddleware, tokenMiddleware, roleMiddleware('delivery')], withdrawalController.getMyEarnings);

// Delivery partner withdrawal requests
router.post('/', [languageMiddleware, tokenMiddleware, roleMiddleware('delivery')], withdrawalController.requestWithdrawal);

// Admin withdrawal management
router.get('/', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], withdrawalController.getWithdrawals);
router.put('/:id/status', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], withdrawalController.updateWithdrawalStatus);
router.get('/analytics/:partnerId', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], withdrawalController.getWithdrawalAnalytics);

export default router;
