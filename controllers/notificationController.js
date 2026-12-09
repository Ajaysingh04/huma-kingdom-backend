import Notification from '../models/Notification.js';
import Restaurant from '../models/Restaurant.js';
import User from '../models/User.js';

export const notificationController = {
  // Get all notifications for current user / restaurant partner
  getNotifications: async (req, res) => {
    try {
      const userId = req.user._id;
      
      // Find restaurants owned by or staffed by this user
      const ownedRestaurants = await Restaurant.find({ 
        $or: [{ owner: userId }, { 'staff.user': userId }] 
      }).select('_id');
      const restaurantIds = ownedRestaurants.map(r => r._id);

      const query = {
        $or: [
          { user: userId },
          ...(restaurantIds.length > 0 ? [{ restaurant: { $in: restaurantIds } }] : [])
        ]
      };

      const notifications = await Notification.find(query)
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      const unreadCount = notifications.filter(n => !n.isRead).length;

      return res.status(200).json({
        success: true,
        unreadCount,
        notifications
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch notifications',
        error: error.message
      });
    }
  },

  // Mark a single notification as read
  markAsRead: async (req, res) => {
    try {
      const { id } = req.params;
      const notification = await Notification.findByIdAndUpdate(
        id,
        { isRead: true },
        { new: true }
      );

      if (!notification) {
        return res.status(404).json({ success: false, message: 'Notification not found' });
      }

      return res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        notification
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update notification',
        error: error.message
      });
    }
  },

  // Mark all notifications as read
  markAllAsRead: async (req, res) => {
    try {
      const userId = req.user._id;
      const ownedRestaurants = await Restaurant.find({ 
        $or: [{ owner: userId }, { 'staff.user': userId }] 
      }).select('_id');
      const restaurantIds = ownedRestaurants.map(r => r._id);

      const query = {
        $or: [
          { user: userId },
          ...(restaurantIds.length > 0 ? [{ restaurant: { $in: restaurantIds } }] : [])
        ]
      };

      await Notification.updateMany(query, { isRead: true });

      return res.status(200).json({
        success: true,
        message: 'All notifications marked as read'
      });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to mark all notifications as read',
        error: error.message
      });
    }
  },

  // Delete a single notification (Live API)
  deleteNotification: async (req, res) => {
    try {
      const { id } = req.params;
      const notification = await Notification.findByIdAndDelete(id);

      if (!notification) {
        return res.status(404).json({ success: false, message: 'Notification not found' });
      }

      return res.status(200).json({
        success: true,
        message: 'Notification deleted successfully',
        deletedId: id
      });
    } catch (error) {
      console.error('Error deleting notification:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete notification',
        error: error.message
      });
    }
  },

  // Clear all notifications for user / restaurant
  clearAllNotifications: async (req, res) => {
    try {
      const userId = req.user._id;
      const ownedRestaurants = await Restaurant.find({ 
        $or: [{ owner: userId }, { 'staff.user': userId }] 
      }).select('_id');
      const restaurantIds = ownedRestaurants.map(r => r._id);

      const query = {
        $or: [
          { user: userId },
          ...(restaurantIds.length > 0 ? [{ restaurant: { $in: restaurantIds } }] : [])
        ]
      };

      const result = await Notification.deleteMany(query);

      return res.status(200).json({
        success: true,
        message: 'All notifications cleared successfully',
        deletedCount: result.deletedCount
      });
    } catch (error) {
      console.error('Error clearing notifications:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to clear notifications',
        error: error.message
      });
    }
  },

  // Register device push token (FCM / Expo Push Token)
  registerPushToken: async (req, res) => {
    try {
      const userId = req.user._id;
      const { pushToken, platform } = req.body;

      if (!pushToken) {
        return res.status(400).json({ success: false, message: 'Push token is required' });
      }

      // Save token on user
      await User.findByIdAndUpdate(userId, { pushToken });

      // If user is a partner/restaurant owner, also update restaurant record
      await Restaurant.updateMany(
        { $or: [{ owner: userId }, { 'staff.user': userId }] },
        { $set: { fcmToken: pushToken, 'preferences.pushToken': pushToken } }
      );

      return res.status(200).json({
        success: true,
        message: 'Device push token registered successfully'
      });
    } catch (error) {
      console.error('Error registering push token:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to register push token',
        error: error.message
      });
    }
  }
};

export default notificationController;
