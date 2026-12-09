import Category from '../models/Category.js';

export const categoryServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      const result = await Category.findOne(query).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Category findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id) => {
    try {
      const result = await Category.findById(id).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Category findById query Failed.', err);
      return false;
    }
  },

  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      const results = await Category.find(query).sort(data.sort || { name: 1 }).lean();
      return results || [];
    } catch (err) {
      console.error('DB:error Category findAll query Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const category = new Category(insertData);
      const result = await category.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error Category insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where || { _id: identifier || data._id };
      let updateEntity = data.updateEntity || data.data || data;
      const result = await Category.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Category update Failed.', err);
      return false;
    }
  },

  delete: async (data) => {
    try {
      const query = data.where || data;
      const result = await Category.findOneAndDelete(query);
      return result ? true : false;
    } catch (err) {
      console.error('DB:error Category delete Failed.', err);
      return false;
    }
  }
};

export default categoryServices;
