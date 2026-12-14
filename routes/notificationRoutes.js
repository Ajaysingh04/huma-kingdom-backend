import express from 'express';
import notificationController from '../controllers/notificationController.js';
import { tokenMiddleware } from '../middleware/tokenMiddleware.js';
import { languageMiddleware } from '../middleware/languageMiddleware.js';

const router = express.Router();

// All notification routes require authentication (use same JWT middleware as rest of app)
router.use([languageMiddleware, tokenMiddleware]);

// GET all notifications
router.get('/', notificationController.getNotifications);

// POST register push token
router.post('/register-token', notificationController.registerPushToken);

// PUT mark all as read
router.put('/read-all', notificationController.markAllAsRead);

// PUT mark single notification as read
router.put('/:id/read', notificationController.markAsRead);

// DELETE clear all notifications
router.delete('/clear-all', notificationController.clearAllNotifications);

// DELETE single notification by ID
router.delete('/:id', notificationController.deleteNotification);

export default router;
