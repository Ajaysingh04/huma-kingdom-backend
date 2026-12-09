import Review from '../models/Review.js';

export const reviewServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      let queryBuilder = Review.findOne(query);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Review findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id, data = {}) => {
    try {
      let queryBuilder = Review.findById(id);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Review findById query Failed.', err);
      return false;
    }
  },

  findAll: async (data = {}) => {
    try {
      const query = data.where || {};
      let queryBuilder = Review.find(query);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      if (data.sort) queryBuilder = queryBuilder.sort(data.sort);
      if (data.limit) queryBuilder = queryBuilder.limit(data.limit);
      const results = await queryBuilder.lean();
      return results || [];
    } catch (err) {
      console.error('DB:error Review findAll query Failed.', err);
      return [];
    }
  },

  insert: async (insertData) => {
    try {
      const review = new Review(insertData);
      const result = await review.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error Review insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where || { _id: identifier || data._id };
      let updateEntity = data.updateEntity || data.data || data;
      const result = await Review.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error Review update Failed.', err);
      return false;
    }
  },

  delete: async (data) => {
    try {
      const query = data.where || data;
      const result = await Review.findOneAndDelete(query);
      return result ? true : false;
    } catch (err) {
      console.error('DB:error Review delete Failed.', err);
      return false;
    }
  }
};

export default reviewServices;
