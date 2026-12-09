import express from 'express';
import orderController from '../controllers/orderController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// Order Checkout & Verification
router.post('/', [languageMiddleware, tokenMiddleware], orderController.createOrder);
router.post('/razorpay-intent', [languageMiddleware, tokenMiddleware], orderController.createRazorpayIntent);
router.post('/verify-payment', [languageMiddleware, tokenMiddleware], orderController.verifyPayment);

// Order Queries
router.get('/myorders', [languageMiddleware, tokenMiddleware], orderController.getMyOrders);
router.get('/admin/all', [languageMiddleware, tokenMiddleware, roleMiddleware('admin')], orderController.getAllOrders);
router.get('/partner', [languageMiddleware, tokenMiddleware, roleMiddleware('partner', 'admin')], orderController.getPartnerOrders);
router.get('/:id', [languageMiddleware, tokenMiddleware], orderController.getOrderById);

// Order Modifications
router.put('/:id/cancel', [languageMiddleware, tokenMiddleware], orderController.cancelOrder);
router.put('/:id/refund', [languageMiddleware, tokenMiddleware], orderController.requestRefund);

// Delivery Partner Operations
router.get('/delivery/assigned', [languageMiddleware, tokenMiddleware, roleMiddleware('delivery', 'admin')], orderController.getAssignedOrders);
router.put('/delivery/coordinates', [languageMiddleware, tokenMiddleware, roleMiddleware('delivery')], orderController.updateDeliveryCoordinates);

// Status Modifier (Admin, Partner, Delivery)
router.put('/:id/status', [languageMiddleware, tokenMiddleware, roleMiddleware('admin', 'delivery', 'partner')], orderController.updateOrderStatus);

export default router;
