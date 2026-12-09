import GroupCart from '../models/GroupCart.js';

export const groupCartServices = {
  find: async (data = {}) => {
    try {
      const query = data.where || data;
      let queryBuilder = GroupCart.findOne(query);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error GroupCart findOne query Failed.', err);
      return false;
    }
  },

  findById: async (id, data = {}) => {
    try {
      let queryBuilder = GroupCart.findById(id);
      if (data.populate) queryBuilder = queryBuilder.populate(data.populate);
      const result = await queryBuilder.lean();
      return result || false;
    } catch (err) {
      console.error('DB:error GroupCart findById query Failed.', err);
      return false;
    }
  },

  insert: async (insertData) => {
    try {
      const groupCart = new GroupCart(insertData);
      const result = await groupCart.save();
      return result ? result.toObject() : false;
    } catch (err) {
      console.error('DB:error GroupCart insert Failed.', err);
      return false;
    }
  },

  update: async (data, identifier) => {
    try {
      let query = data.where || { _id: identifier || data._id };
      let updateEntity = data.updateEntity || data.data || data;
      const result = await GroupCart.findOneAndUpdate(query, updateEntity, {
        new: true,
        runValidators: true
      }).lean();
      return result || false;
    } catch (err) {
      console.error('DB:error GroupCart update Failed.', err);
      return false;
    }
  }
};

export default groupCartServices;
