import Withdrawal from '../models/Withdrawal.js';

export const withdrawalServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      let queryBuilder = Withdrawal.findOne(query);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Withdrawal findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id, data = {}) => {
    try {
      let queryBuilder = Withdrawal.findById(id);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Withdrawal findById query Failed.', err);
      return false;
    }
  },

  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      let queryBuilder = Withdrawal.find(query);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      if (data.sort) queryBuilder = queryBuilder.sort(data.sort);
      const results = await queryBuilder.lean();
      return results || [];
    } catch (err) {
      console.error('DB:error Withdrawal findAll query Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const withdrawal = new Withdrawal(insertData);
      const result = await withdrawal.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error Withdrawal insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where || { _id: identifier || data._id };
      let updateEntity = data.updateEntity || data.data || data;
      const result = await Withdrawal.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Withdrawal update Failed.', err);
      return false;
    }
  }
};

export default withdrawalServices;
