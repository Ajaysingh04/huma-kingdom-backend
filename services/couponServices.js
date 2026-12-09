import Coupon from '../models/Coupon.js';

export const couponServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      const result = await Coupon.findOne(query).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Coupon findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id) => {
    try {
      const result = await Coupon.findById(id).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Coupon findById query Failed.', err);
      return false;
    }
  },

  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      const results = await Coupon.find(query).sort(data.sort || { createdAt: -1 }).lean();
      return results || [];
    } catch (err) {
      console.error('DB:error Coupon findAll query Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const coupon = new Coupon(insertData);
      const result = await coupon.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error Coupon insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where || { _id: identifier || data._id };
      let updateEntity = data.updateEntity || data.data || data;
      const result = await Coupon.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Coupon update Failed.', err);
      return false;
    }
  },

  delete: async (data) => {
    try {
      const query = data.where || data;
      const result = await Coupon.findOneAndDelete(query);
      return result ? true : false;
    } catch (err) {
      console.error('DB:error Coupon delete Failed.', err);
      return false;
    }
  }
};

export default couponServices;
