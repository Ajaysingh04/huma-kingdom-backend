import foodServices from '../services/foodServices.js';
import categoryServices from '../services/categoryServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';

export const foodController = {
  // Get all active categories
  getCategories: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const categories = await categoryServices.findAll({ where: { isActive: true } });
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(categories);
    } catch (error) {
      console.error('error on foodController.getCategories:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get all categories for Admin (including inactive)
  getAllCategoriesAdmin: async (req, res) => {
    try {
      const categories = await categoryServices.findAll({});
      return res.status(200).json(categories);
    } catch (error) {
      console.error('error on foodController.getAllCategoriesAdmin:', error);
      return res.status(500).json({ errorMessage: 'Failed to load categories' });
    }
  },

  // Create new Category
  createCategory: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { name, icon, image, filterTag, isActive } = req.body;
    let response = {};

    try {
      const validationResult = await validators.createCategory({ name });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const category = await categoryServices.insert({
        name,
        icon: icon || '🍽️',
        image: image || '',
        filterTag: filterTag || name,
        isActive: isActive !== false
      });
      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(category);
    } catch (error) {
      console.error('error on foodController.createCategory:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update Category
  updateCategory: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, icon, image, filterTag, isActive } = req.body;
      const updated = await categoryServices.findByIdAndUpdate(id, {
        ...(name !== undefined ? { name } : {}),
        ...(icon !== undefined ? { icon } : {}),
        ...(image !== undefined ? { image } : {}),
        ...(filterTag !== undefined ? { filterTag } : {}),
        ...(isActive !== undefined ? { isActive } : {})
      });
      if (!updated) return res.status(404).json({ errorMessage: 'Category not found' });
      return res.status(200).json(updated);
    } catch (error) {
      console.error('error on foodController.updateCategory:', error);
      return res.status(500).json({ errorMessage: 'Failed to update category' });
    }
  },

  // Toggle Category Active/Inactive
  toggleCategoryActive: async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await categoryServices.findById(id);
      if (!existing) return res.status(404).json({ errorMessage: 'Category not found' });
      const updated = await categoryServices.findByIdAndUpdate(id, { isActive: !existing.isActive });
      return res.status(200).json(updated);
    } catch (error) {
      console.error('error on foodController.toggleCategoryActive:', error);
      return res.status(500).json({ errorMessage: 'Failed to toggle category' });
    }
  },

  // Delete Category
  deleteCategory: async (req, res) => {
    try {
      const { id } = req.params;
      await categoryServices.findByIdAndDelete(id);
      return res.status(200).json({ message: 'Category deleted successfully' });
    } catch (error) {
      console.error('error on foodController.deleteCategory:', error);
      return res.status(500).json({ errorMessage: 'Failed to delete category' });
    }
  },

  // Get menu for a restaurant grouped by categories
  getRestaurantMenu: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const restaurantId = process.env.SINGLE_VENDOR_RESTAURANT_ID || req.params.restaurantId;
    let response = {};

    try {
      const foods = await foodServices.findAll({
        where: { restaurant: restaurantId, inStock: true },
        populate: 'category'
      });

      const menuMap = {};
      foods.forEach((item) => {
        const catName = item.category ? item.category.name : 'Uncategorized';
        if (!menuMap[catName]) {
          menuMap[catName] = [];
        }
        menuMap[catName].push({
          id: item._id,
          _id: item._id,
          name: item.name,
          description: item.description,
          price: item.price,
          image: item.image,
          isVeg: item.isVeg,
          rating: item.rating,
          inStock: item.inStock
        });
      });

      const formattedMenu = Object.keys(menuMap).map((categoryName) => ({
        category: categoryName,
        items: menuMap[categoryName]
      }));

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(formattedMenu);
    } catch (error) {
      console.error('error on foodController.getRestaurantMenu:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get all foods list
  getFoods: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const filter = {};
      if (req.query.all !== 'true') {
        filter.inStock = true;
      }
      if (process.env.SINGLE_VENDOR_RESTAURANT_ID) {
        filter.restaurant = process.env.SINGLE_VENDOR_RESTAURANT_ID;
      }
      const foods = await foodServices.findAll({
        where: filter,
        populate: 'restaurant'
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(foods);
    } catch (error) {
      console.error('error on foodController.getFoods:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Create new food dish
  createFood: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { name, description, price, isVeg, category, restaurant } = req.body;
    let response = {};

    try {
      const validationResult = await validators.createFood({ name, price });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      if (process.env.SINGLE_VENDOR_RESTAURANT_ID) {
        restaurant = process.env.SINGLE_VENDOR_RESTAURANT_ID;
      }
      if (!restaurant) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Restaurant is required to create a menu item.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const image = req.fileUrl || req.body.image || '/assets/dish_default.jpg';
      const food = await foodServices.insert({
        name,
        description,
        price: parseFloat(price),
        image,
        isVeg: isVeg === 'true' || isVeg === true,
        category,
        restaurant
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(food);
    } catch (error) {
      console.error('error on foodController.createFood:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update Food dish
  updateFood: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const updates = { ...req.body };
      if (process.env.SINGLE_VENDOR_RESTAURANT_ID) {
        updates.restaurant = process.env.SINGLE_VENDOR_RESTAURANT_ID;
      }
      if (req.fileUrl) updates.image = req.fileUrl;
      if (updates.price !== undefined) updates.price = parseFloat(updates.price);
      if (updates.isVeg !== undefined) updates.isVeg = updates.isVeg === 'true' || updates.isVeg === true;

      const updated = await foodServices.update({
        where: { _id: req.params.id },
        updateEntity: updates
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updated);
    } catch (error) {
      console.error('error on foodController.updateFood:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Delete Food dish
  deleteFood: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const updated = await foodServices.update({
        where: { _id: req.params.id },
        updateEntity: { inStock: false }
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.FOOD_DEACTIVATED });
    } catch (error) {
      console.error('error on foodController.deleteFood:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  getCategories,
  createCategory,
  getRestaurantMenu,
  getFoods,
  createFood,
  updateFood,
  deleteFood
} = foodController;

export default foodController;
