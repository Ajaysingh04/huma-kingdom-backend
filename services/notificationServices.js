import Notification from '../models/Notification.js';

export const notificationServices = {
  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      const results = await Notification.find(query).sort(data.sort || { createdAt: -1 }).lean();
      return results || [];
    } catch (err) {
      console.error('DB:error Notification findAll Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const notification = new Notification(insertData);
      const result = await notification.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error Notification insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where || { _id: identifier || data._id };
      let updateEntity = data.updateEntity || data.data || data;
      const result = await Notification.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Notification update Failed.', err);
      return false;
    }
  }
};

export default notificationServices;
