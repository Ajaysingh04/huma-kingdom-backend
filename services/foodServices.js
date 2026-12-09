import Food from '../models/Food.js';

export const foodServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      let queryBuilder = Food.findOne(query);
      if (data.select) queryBuilder = queryBuilder.select(data.select);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Food findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id, data = {}) => {
    try {
      let queryBuilder = Food.findById(id);
      if (data.select) queryBuilder = queryBuilder.select(data.select);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Food findById query Failed.', err);
      return false;
    }
  },

  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      let queryBuilder = Food.find(query);
      if (data.select) queryBuilder = queryBuilder.select(data.select);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      if (data.sort) queryBuilder = queryBuilder.sort(data.sort);
      if (data.limit) queryBuilder = queryBuilder.limit(data.limit);
      if (data.skip) queryBuilder = queryBuilder.skip(data.skip);
      const results = await queryBuilder.lean();
      return results || [];
    } catch (err) {
      console.error('DB:error Food findAll query Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const food = new Food(insertData);
      const result = await food.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error Food insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where;
      let updateEntity = data.updateEntity || data.data;

      if (!query && identifier) {
        query = { _id: identifier };
      } else if (!query && data._id) {
        query = { _id: data._id };
      } else if (!query) {
        query = data;
      }

      if (!updateEntity) {
        updateEntity = data.updateEntity || data;
      }

      const result = await Food.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Food update Failed.', err);
      return false;
    }
  },

  delete: async (data) => {
    try {
      const query = data.where || data;
      const result = await Food.findOneAndDelete(query);
      return result ? true : false;
    } catch (err) {
      console.error('DB:error Food delete Failed.', err);
      return false;
    }
  },

  count: async (data = {}) => {
    try {
      const query = data.where || data;
      return await Food.countDocuments(query);
    } catch (err) {
      console.error('DB:error Food count Failed.', err);
      return 0;
    }
  }
};

export default foodServices;
