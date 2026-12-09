import express from 'express';
import partnerController from '../controllers/partnerController.js';
import orderController from '../controllers/orderController.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';

const router = express.Router();

// Staff Invite Accept (requires logged-in user context)
router.post('/staff/accept', [languageMiddleware, tokenMiddleware], partnerController.acceptStaffInvite);

// Partner Restricted Routes
router.use([languageMiddleware, tokenMiddleware, roleMiddleware('partner', 'admin')]);

// Dashboard & Analytics
router.get('/dashboard-stats', partnerController.getDashboardStats);

// Orders
router.get('/orders', partnerController.getOrders);
router.put('/orders/:id/status', orderController.updateOrderStatus);

// Menu CRUD
router.get('/menu', partnerController.getMenu);
router.post('/menu', partnerController.addMenuItem);
router.put('/menu/:id', partnerController.updateMenuItem);
router.delete('/menu/:id', partnerController.deleteMenuItem);
router.put('/menu/:id/stock', partnerController.updateFoodStock);

// Promos / Offers
router.get('/promos', partnerController.getPromos);
router.post('/promos', partnerController.createPromo);

// Staff Management
router.get('/staff', partnerController.getStaff);
router.post('/staff/invite', partnerController.inviteStaff);

// Profile & Reviews
router.get('/profile', partnerController.getProfile);
router.put('/profile', partnerController.updateProfile);
router.get('/reviews', partnerController.getPartnerReviews);

export default router;
