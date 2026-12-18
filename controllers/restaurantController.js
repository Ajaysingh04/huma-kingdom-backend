import restaurantServices from '../services/restaurantServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';

const formatRestaurantResponse = (data) => {
  if (!data) return data;
  if (Array.isArray(data)) {
    return data.map(r => formatRestaurantResponse(r));
  }
  const obj = typeof data.toObject === 'function' ? data.toObject() : { ...data };
  if (obj.address && typeof obj.address === 'object') {
    obj.addressDetails = { ...obj.address };
    obj.address = [obj.address.street, obj.address.city, obj.address.state].filter(Boolean).join(', ') || 'Indore, MP';
  }
  obj.cuisines = Array.isArray(obj.cuisineTypes) ? obj.cuisineTypes : Array.isArray(obj.cuisines) ? obj.cuisines : ['North Indian', 'Fast Food'];
  obj.banner = obj.bannerImage || obj.banner || obj.image || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800';
  obj.priceForTwo = obj.costForTwo || obj.priceForTwo || 400;
  obj.isPureVeg = obj.isVeg !== undefined ? obj.isVeg : (obj.isPureVeg || false);
  return obj;
};

export const restaurantController = {
  // Get all restaurants with search & filters
  getRestaurants: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { search, cuisine, rating, sort, isDining } = req.query;
    let response = {};

    try {
      let queryObject = { isActive: { $ne: false } };
      // When single-vendor mode is configured, the public catalog must only
      // expose the restaurant that owns the shared menu.
      if (process.env.SINGLE_VENDOR_RESTAURANT_ID) {
        queryObject._id = process.env.SINGLE_VENDOR_RESTAURANT_ID;
      }

      if (isDining !== undefined) {
        queryObject.isDining = isDining === 'true';
      }

      if (cuisine && cuisine !== 'all') {
        queryObject.cuisineTypes = { $in: [new RegExp(cuisine, 'i')] };
      }

      if (search) {
        queryObject.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { cuisineTypes: { $in: [new RegExp(search, 'i')] } },
          { 'address.street': { $regex: search, $options: 'i' } },
          { 'address.city': { $regex: search, $options: 'i' } }
        ];
      }

      if (rating) {
        queryObject.rating = { $gte: parseFloat(rating) };
      }

      let sortOption = { createdAt: -1 };
      if (sort === 'rating') sortOption = { rating: -1 };
      else if (sort === 'time') sortOption = { deliveryTime: 1 };
      else if (sort === 'cost-low') sortOption = { costForTwo: 1 };
      else if (sort === 'cost-high') sortOption = { costForTwo: -1 };

      const restaurants = await restaurantServices.findAll({
        where: queryObject,
        sort: sortOption
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(formatRestaurantResponse(restaurants));
    } catch (error) {
      console.error('error on restaurantController.getRestaurants:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get single restaurant by ID
  getRestaurantById: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const restaurantId = process.env.SINGLE_VENDOR_RESTAURANT_ID || req.params.id;
      const restaurant = await restaurantServices.findById(restaurantId);
      if (!restaurant) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.RESTAURANT_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(formatRestaurantResponse(restaurant));
    } catch (error) {
      console.error('error on restaurantController.getRestaurantById:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Create restaurant
  createRestaurant: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { name, description, cuisineTypes, deliveryTime, distance, costForTwo, featured } = req.body;
    let response = {};

    try {
      const validationResult = await validators.createRestaurant({ name, deliveryTime, costForTwo });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const bannerImage = req.fileUrl || '/assets/res_default.jpg';
      const parsedCuisines = typeof cuisineTypes === 'string' ? cuisineTypes.split(',').map(s => s.trim()) : cuisineTypes;

      const restaurant = await restaurantServices.insert({
        name,
        description,
        bannerImage,
        cuisineTypes: parsedCuisines || [],
        deliveryTime: parseInt(deliveryTime) || 30,
        distance: distance ? parseFloat(distance) : 2.5,
        costForTwo: parseInt(costForTwo) || 400,
        featured: featured === 'true' || featured === true
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(restaurant);
    } catch (error) {
      console.error('error on restaurantController.createRestaurant:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update restaurant
  updateRestaurant: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const updates = { ...req.body };
      if (req.fileUrl) {
        updates.bannerImage = req.fileUrl;
      }
      if (updates.cuisineTypes && typeof updates.cuisineTypes === 'string') {
        updates.cuisineTypes = updates.cuisineTypes.split(',').map(s => s.trim());
      }
      if (updates.deliveryTime !== undefined) updates.deliveryTime = parseInt(updates.deliveryTime);
      if (updates.costForTwo !== undefined) updates.costForTwo = parseInt(updates.costForTwo);
      if (updates.distance !== undefined) updates.distance = parseFloat(updates.distance);

      const updated = await restaurantServices.update({
        where: { _id: req.params.id },
        updateEntity: updates
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.RESTAURANT_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updated);
    } catch (error) {
      console.error('error on restaurantController.updateRestaurant:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Delete/Deactivate restaurant
  deleteRestaurant: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const updated = await restaurantServices.update({
        where: { _id: req.params.id },
        updateEntity: { isActive: false }
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.RESTAURANT_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.RESTAURANT_DEACTIVATED });
    } catch (error) {
      console.error('error on restaurantController.deleteRestaurant:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant
} = restaurantController;

export default restaurantController;
