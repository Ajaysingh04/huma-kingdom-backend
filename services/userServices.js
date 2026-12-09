import User from '../models/User.js';

export const userServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      let queryBuilder = User.findOne(query);
      if (data.select) queryBuilder = queryBuilder.select(data.select);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error User findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id, data = {}) => {
    try {
      let queryBuilder = User.findById(id);
      if (data.select) queryBuilder = queryBuilder.select(data.select);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error User findById query Failed.', err);
      return false;
    }
  },

  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      let queryBuilder = User.find(query);
      if (data.select) queryBuilder = queryBuilder.select(data.select);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      if (data.sort) queryBuilder = queryBuilder.sort(data.sort);
      if (data.limit) queryBuilder = queryBuilder.limit(data.limit);
      if (data.skip) queryBuilder = queryBuilder.skip(data.skip);
      const results = await queryBuilder.lean();
      return results || [];
    } catch (err) {
      console.error('DB:error User findAll query Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const newUser = new User(insertData);
      const result = await newUser.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error User insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where;
      let updateEntity = data.updateEntity || data.data;

      if (!query && identifier) {
        query = { _id: identifier };
      } else if (!query && data.publicId) {
        query = { publicId: data.publicId };
      } else if (!query && data._id) {
        query = { _id: data._id };
      } else if (!query) {
        query = data;
      }

      if (!updateEntity) {
        updateEntity = data.updateEntity || data;
      }

      const result = await User.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error User update Failed.', err);
      return false;
    }
  },

  delete: async (data) => {
    try {
      const query = data.where || data;
      const result = await User.findOneAndDelete(query);
      return result ? true : false;
    } catch (err) {
      console.error('DB:error User delete Failed.', err);
      return false;
    }
  },

  count: async (data = {}) => {
    try {
      const query = data.where || data;
      return await User.countDocuments(query);
    } catch (err) {
      console.error('DB:error User count Failed.', err);
      return 0;
    }
  }
};

export default userServices;
