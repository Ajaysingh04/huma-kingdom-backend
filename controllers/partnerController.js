import crypto from 'crypto';
import mongoose from 'mongoose';
import restaurantServices from '../services/restaurantServices.js';
import orderServices from '../services/orderServices.js';
import foodServices from '../services/foodServices.js';
import categoryServices from '../services/categoryServices.js';
import reviewServices from '../services/reviewServices.js';
import couponServices from '../services/couponServices.js';
import sendEmail from '../utilities/emailUtility.js';
import languageUtility from '../utilities/languageUtility.js';

export const partnerController = {
  // Get dashboard statistics
  getDashboardStats: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const restaurants = await restaurantServices.findAll({
        where: { $or: [{ owner: userId }, { 'staff.user': userId }] }
      });
      const restaurantIds = restaurants.map((r) => r._id);
      const restaurant = restaurants.find((r) => /Huma Kingdom Store/i.test(r.name || '')) || restaurants[0];

      if (!restaurant) {
        // Return default empty dynamic state if no restaurant registered yet
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json({
          totalOrders: 0,
          totalRevenue: 0,
          pendingOrders: 0,
          completedOrders: 0,
          cancelledOrders: 0,
          restaurantRating: 4.8,
          weeklySales: [
            { label: 'Mon', height: '20%', amount: 0 },
            { label: 'Tue', height: '20%', amount: 0 },
            { label: 'Wed', height: '20%', amount: 0 },
            { label: 'Thu', height: '20%', amount: 0 },
            { label: 'Fri', height: '20%', amount: 0 },
            { label: 'Sat', height: '20%', amount: 0 },
            { label: 'Sun', height: '20%', amount: 0 }
          ],
          topSellingItems: []
        });
      }

      const orders = await orderServices.findAll({ 
        where: { restaurant: { $in: restaurantIds } },
        populate: 'items.food'
      });

      let totalRevenue = 0;
      let todayRevenue = 0;
      let pendingOrders = 0;
      let completedOrders = 0;
      let cancelledOrders = 0;

      const todayMidnight = new Date();
      todayMidnight.setHours(0, 0, 0, 0);

      // Group sales by day of week
      const daySales = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
      const dayKeys = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      
      // Dish sales counter
      const dishSalesCount = {};

      orders.forEach((order) => {
        const grandTotal = Number(order.billDetails?.grandTotal || order.totalAmount || 0);
        const orderDate = new Date(order.createdAt || Date.now());
        const dayName = dayKeys[orderDate.getDay()] || 'Mon';

        // Check if order was placed today
        if (orderDate >= todayMidnight) {
          todayRevenue += grandTotal;
        }

        if (order.status === 'delivered') {
          totalRevenue += grandTotal;
          completedOrders += 1;
          if (daySales[dayName] !== undefined) {
            daySales[dayName] += grandTotal;
          }
        } else if (order.status === 'cancelled') {
          cancelledOrders += 1;
        } else if (['placed', 'pending', 'confirmed', 'preparing', 'ready', 'out-for-delivery'].includes((order.status || '').toLowerCase())) {
          pendingOrders += 1;
          // Count active order amount in daySales if no delivered orders yet
          if (daySales[dayName] !== undefined) {
            daySales[dayName] += grandTotal;
          }
        }

        // Count dish orders
        (order.items || []).forEach((it) => {
          const foodName = it.food?.name || it.name || 'Delicious Dish';
          const foodPrice = Number(it.price || it.food?.price || 250);
          const foodImage = it.food?.image || it.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200';
          const qty = Number(it.quantity || 1);

          if (!dishSalesCount[foodName]) {
            dishSalesCount[foodName] = {
              name: foodName,
              orders: 0,
              price: foodPrice,
              img: foodImage
            };
          }
          dishSalesCount[foodName].orders += qty;
        });
      });

      // If totalRevenue is 0 but orders exist, use sum of valid active order totals
      if (totalRevenue === 0 && orders.length > 0) {
        totalRevenue = orders
          .filter(o => o.status !== 'cancelled')
          .reduce((sum, o) => sum + Number(o.billDetails?.grandTotal || o.totalAmount || 0), 0);
      }

      // Compute weekly sales array
      const maxSales = Math.max(...Object.values(daySales), 100);
      const weeklySales = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
        const amount = daySales[day] || 0;
        const heightPct = amount > 0 ? Math.max(25, Math.round((amount / maxSales) * 100)) : 15;
        return {
          label: day,
          height: `${heightPct}%`,
          amount
        };
      });

      // Top selling dishes (or fallback to restaurant's menu dishes)
      let topSellingItems = Object.values(dishSalesCount).sort((a, b) => b.orders - a.orders).slice(0, 5);
      
      if (topSellingItems.length === 0) {
        const foods = await foodServices.findAll({ where: { restaurant: restaurant._id }, limit: 4 });
        topSellingItems = foods.map((f, idx) => ({
          name: f.name,
          orders: 0,
          price: f.price,
          img: f.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'
        }));
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        totalOrders: orders.length,
        totalRevenue,
        todayRevenue: todayRevenue > 0 ? todayRevenue : totalRevenue,
        revenue: totalRevenue,
        pendingOrders,
        activeOrders: pendingOrders,
        completedOrders,
        cancelledOrders,
        rating: restaurant.rating || 4.8,
        restaurantRating: restaurant.rating || 4.8,
        restaurantName: restaurant.name,
        weeklySales,
        topSellingItems
      });
    } catch (error) {
      console.error('error on partnerController.getDashboardStats:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get orders for restaurant partner
  getOrders: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const restaurants = await restaurantServices.findAll({
        where: { $or: [{ owner: userId }, { 'staff.user': userId }] }
      });
      const restaurantIds = restaurants.map((r) => r._id);

      if (restaurantIds.length === 0) {
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json([]);
      }

      const orders = await orderServices.findAll({
        where: { restaurant: { $in: restaurantIds } },
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'restaurant', select: 'name address phone' },
          { path: 'deliveryPartner', select: 'name phone' },
          { path: 'items.food', select: 'name image isVeg price' }
        ],
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(orders);
    } catch (error) {
      console.error('error on partnerController.getOrders:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get menu items for restaurant partner
  getMenu: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      let restaurant = await restaurantServices.find({ where: { owner: userId } });
      if (!restaurant) {
        restaurant = await restaurantServices.find({ where: { 'staff.user': userId } });
      }

      if (!restaurant) {
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json([]);
      }

      const foods = await foodServices.findAll({
        where: { restaurant: restaurant._id },
        populate: 'category'
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(foods);
    } catch (error) {
      console.error('error on partnerController.getMenu:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Add new food item to menu
  addMenuItem: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { name, description, price, category, image, isVeg, isBestseller, isCombo, inStock } = req.body;
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      let restaurant = await restaurantServices.find({ where: { owner: userId } });
      if (!restaurant) {
        restaurant = await restaurantServices.find({ where: { 'staff.user': userId } });
      }

      if (!restaurant) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'Please set up your restaurant profile first.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      if (!name || !price) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Dish name and price are required.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Resolve category by ID or name
      let categoryId = null;
      let categoryName = 'General';

      if (category) {
        if (mongoose.Types.ObjectId.isValid(category)) {
          const catDoc = await categoryServices.findById(category);
          if (catDoc) {
            categoryId = catDoc._id;
            categoryName = catDoc.name;
          }
        } else {
          // Category passed as name string
          let catDoc = await categoryServices.find({ where: { name: { $regex: new RegExp(`^${category}$`, 'i') } } });
          if (!catDoc) {
            catDoc = await categoryServices.insert({ name: category, icon: '🍽️', filterTag: category });
          }
          if (catDoc) {
            categoryId = catDoc._id;
            categoryName = catDoc.name;
          }
        }
      }

      const defaultImages = [
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80',
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=80',
        'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80',
        'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80'
      ];
      const finalImage = image && image.trim() !== '' 
        ? image 
        : defaultImages[Math.floor(Math.random() * defaultImages.length)];

      const newFood = await foodServices.insert({
        name,
        description: description || `Fresh and delicious ${name} prepared by expert chefs.`,
        price: parseFloat(price),
        category: categoryId,
        categoryName,
        restaurant: restaurant._id,
        image: finalImage,
        isVeg: isVeg !== undefined ? isVeg : true,
        isBestseller: isBestseller || false,
        isCombo: isCombo || false,
        inStock: inStock !== undefined ? inStock : true,
        rating: 4.8
      });

      // Update restaurant cuisine types if new category added
      if (categoryName && !restaurant.cuisineTypes?.includes(categoryName)) {
        const updatedCuisines = [...(restaurant.cuisineTypes || []), categoryName];
        await restaurantServices.update({
          where: { _id: restaurant._id },
          updateEntity: { cuisineTypes: updatedCuisines }
        });
      }

      const populatedFood = await foodServices.findById(newFood._id, { populate: 'category' });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(populatedFood || newFood);
    } catch (error) {
      console.error('error on partnerController.addMenuItem:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update existing food item
  updateMenuItem: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { id } = req.params;
    let { name, description, price, category, image, isVeg, isBestseller, isCombo, inStock } = req.body;
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      let restaurant = await restaurantServices.find({ where: { owner: userId } });
      if (!restaurant) {
        restaurant = await restaurantServices.find({ where: { 'staff.user': userId } });
      }

      const food = await foodServices.findById(id);
      if (!food) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }
      const foodRestaurantId = (food.restaurant?._id || food.restaurant)?.toString();
      if (!restaurant || foodRestaurantId !== restaurant._id.toString()) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.FORBIDDEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (price !== undefined) updateData.price = parseFloat(price);
      if (image !== undefined && image.trim() !== '') updateData.image = image;
      if (isVeg !== undefined) updateData.isVeg = isVeg;
      if (isBestseller !== undefined) updateData.isBestseller = isBestseller;
      if (isCombo !== undefined) updateData.isCombo = isCombo;
      if (inStock !== undefined) updateData.inStock = inStock;

      if (category) {
        if (mongoose.Types.ObjectId.isValid(category)) {
          updateData.category = category;
        } else {
          let catDoc = await categoryServices.find({ where: { name: { $regex: new RegExp(`^${category}$`, 'i') } } });
          if (!catDoc) {
            catDoc = await categoryServices.insert({ name: category, icon: '🍽️', filterTag: category });
          }
          if (catDoc) {
            updateData.category = catDoc._id;
            updateData.categoryName = catDoc.name;
          }
        }
      }

      const updated = await foodServices.update({
        where: { _id: id },
        updateEntity: updateData
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const populatedFood = await foodServices.findById(id, { populate: 'category' });
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(populatedFood || updated);
    } catch (error) {
      console.error('error on partnerController.updateMenuItem:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Delete food item
  deleteMenuItem: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { id } = req.params;
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      let restaurant = await restaurantServices.find({ where: { owner: userId } });
      if (!restaurant) {
        restaurant = await restaurantServices.find({ where: { 'staff.user': userId } });
      }

      const food = await foodServices.findById(id);
      if (!food) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }
      const foodRestaurantId = (food.restaurant?._id || food.restaurant)?.toString();
      if (!restaurant || foodRestaurantId !== restaurant._id.toString()) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.FORBIDDEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      // Keep the food document for historical order references; removing it
      // from stock hides it from customers while preserving order details.
      const deleted = await foodServices.update({
        where: { _id: id },
        updateEntity: { inStock: false }
      });
      if (!deleted) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: 'Menu item removed successfully.' });
    } catch (error) {
      console.error('error on partnerController.deleteMenuItem:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update Food Stock toggle
  updateFoodStock: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { inStock } = req.body;
    let response = {};

    try {
      const updated = await foodServices.update({
        where: { _id: req.params.id },
        updateEntity: { inStock }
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
      console.error('error on partnerController.updateFoodStock:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get partner profile
  getProfile: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      let restaurant = await restaurantServices.find({ where: { owner: userId } });
      if (!restaurant) {
        restaurant = await restaurantServices.find({ where: { 'staff.user': userId } });
      }

      if (!restaurant) {
        // Return default new restaurant draft structure
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json({
          name: '',
          description: '',
          bannerImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
          image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
          address: { street: '', city: 'Indore', state: 'MP', zipCode: '452001' },
          cuisineTypes: ['North Indian', 'Fast Food'],
          costForTwo: 400,
          deliveryTime: 25,
          bankDetails: { bankName: '', accountNumber: '', accountHolderName: '', ifscCode: '' },
          gstDetails: { gstNumber: '', panNumber: '' },
          openingHours: { open: '10:00 AM', close: '11:00 PM' }
        });
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(restaurant);
    } catch (error) {
      console.error('error on partnerController.getProfile:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update or Create partner profile
  updateProfile: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const userId = req.user._id || res.locals.userData?._id;
    let response = {};

    try {
      const {
        name,
        description,
        address,
        phone,
        bankDetails,
        gstDetails,
        openingHours,
        bannerImage,
        image,
        banner,
        cuisineTypes,
        cuisines,
        costForTwo,
        priceForTwo,
        deliveryTime
      } = req.body;

      const updateEntity = {
        isActive: true,
        featured: true
      };

      if (name) updateEntity.name = name;
      if (description) updateEntity.description = description;
      if (address) {
        if (typeof address === 'string') {
          updateEntity.address = { street: address, city: 'Indore', state: 'MP', zipCode: '452001' };
        } else {
          updateEntity.address = address;
        }
      }
      if (phone) updateEntity.phone = phone;
      if (bankDetails) updateEntity.bankDetails = bankDetails;
      if (gstDetails) updateEntity.gstDetails = gstDetails;
      if (openingHours) updateEntity.openingHours = openingHours;

      const resolvedBanner = bannerImage || image || banner;
      if (resolvedBanner) {
        updateEntity.bannerImage = resolvedBanner;
        updateEntity.image = resolvedBanner;
      }

      const resolvedCuisines = cuisineTypes || cuisines;
      if (resolvedCuisines) {
        updateEntity.cuisineTypes = Array.isArray(resolvedCuisines)
          ? resolvedCuisines
          : typeof resolvedCuisines === 'string'
          ? resolvedCuisines.split(',').map(s => s.trim())
          : [resolvedCuisines];
      }

      const resolvedCost = costForTwo || priceForTwo;
      if (resolvedCost) updateEntity.costForTwo = parseFloat(resolvedCost);
      if (deliveryTime) updateEntity.deliveryTime = parseInt(deliveryTime) || 30;
      if (req.body.isOpenNow !== undefined) updateEntity.isOpenNow = Boolean(req.body.isOpenNow);
      if (req.body.isOnline !== undefined) updateEntity.isOpenNow = Boolean(req.body.isOnline);

      let restaurant = await restaurantServices.find({ where: { owner: userId } });

      if (restaurant) {
        // Update existing restaurant
        const updated = await restaurantServices.update({
          where: { owner: userId },
          updateEntity
        });
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json(updated);
      } else {
        // Create new restaurant linked to this partner
        const created = await restaurantServices.insert({
          ...updateEntity,
          name: updateEntity.name || 'My Gourmet Restaurant',
          bannerImage: updateEntity.bannerImage || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
          image: updateEntity.bannerImage || 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&q=80',
          owner: userId,
          rating: 4.8,
          reviewsCount: 1,
          deliveryTime: updateEntity.deliveryTime || 30,
          costForTwo: updateEntity.costForTwo || 450,
          cuisineTypes: updateEntity.cuisineTypes || ['North Indian', 'Fast Food']
        });

        res.statusCode = constants.CREATED_STATUS_CODE;
        return res.json(created);
      }
    } catch (error) {
      console.error('error on partnerController.updateProfile:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get staff list
  getStaff: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const restaurant = await restaurantServices.find({
        where: { owner: userId },
        populate: { path: 'staff.user', select: 'name email avatar' }
      });

      if (!restaurant) {
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json({ staff: [], invites: [] });
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        staff: restaurant.staff || [],
        invites: restaurant.staffInvites || []
      });
    } catch (error) {
      console.error('error on partnerController.getStaff:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Invite new staff
  inviteStaff: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { email, role } = req.body;
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const restaurant = await restaurantServices.find({ where: { owner: userId } });

      if (!restaurant) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.RESTAURANT_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const existingInvite = restaurant.staffInvites?.find((inv) => inv.email === email);
      if (existingInvite) {
        response.error = constants.DUPLICATE_ACCOUNT_EXIST_ERROR;
        response.errorMessage = constants.STAFF_INVITE_EXISTS;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      const staffInvites = restaurant.staffInvites || [];
      staffInvites.push({
        email,
        role: role || 'Kitchen Staff',
        token,
        expiresAt
      });

      await restaurantServices.update({
        where: { _id: restaurant._id },
        updateEntity: { staffInvites }
      });

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      const joinLink = `${clientUrl}/staff/join/${token}`;

      await sendEmail({
        email,
        subject: `Invitation to join ${restaurant.name} on Appsica`,
        html: `<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
                <h2 style="color: #f43f5e;">Appsica Partner Invite</h2>
                <p><strong>${restaurant.name}</strong> has invited you to join their restaurant team as a <strong>${role}</strong>.</p>
                <a href="${joinLink}" style="display:inline-block; background:#f43f5e; color:#fff; padding:10px 20px; border-radius:6px; text-decoration:none; font-weight:bold;">Accept & Join</a>
                <p style="color:#64748b; font-size:12px; margin-top:20px;">This invite link expires in 7 days.</p>
               </div>`
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.STAFF_INVITE_SENT, token });
    } catch (error) {
      console.error('error on partnerController.inviteStaff:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Accept staff invite
  acceptStaffInvite: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { token } = req.body;
    const userId = req.user._id || res.locals.userData?._id;
    let response = {};

    try {
      const restaurant = await restaurantServices.find({ where: { 'staffInvites.token': token } });
      if (!restaurant) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'Invalid or expired invite link.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const inviteIndex = restaurant.staffInvites.findIndex((inv) => inv.token === token);
      const invite = restaurant.staffInvites[inviteIndex];

      if (new Date() > new Date(invite.expiresAt)) {
        restaurant.staffInvites.splice(inviteIndex, 1);
        await restaurantServices.update({
          where: { _id: restaurant._id },
          updateEntity: { staffInvites: restaurant.staffInvites }
        });

        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.STAFF_INVITE_EXPIRED;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Check if already staff
      const isAlreadyStaff = restaurant.staff?.some((s) => s.user?.toString() === userId.toString());
      if (isAlreadyStaff) {
        restaurant.staffInvites.splice(inviteIndex, 1);
        await restaurantServices.update({
          where: { _id: restaurant._id },
          updateEntity: { staffInvites: restaurant.staffInvites }
        });

        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.ALREADY_STAFF_MEMBER;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const staff = restaurant.staff || [];
      staff.push({
        user: userId,
        role: invite.role,
        status: 'Active'
      });
      restaurant.staffInvites.splice(inviteIndex, 1);

      await restaurantServices.update({
        where: { _id: restaurant._id },
        updateEntity: { staff, staffInvites: restaurant.staffInvites }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        message: constants.STAFF_JOINED,
        restaurantName: restaurant.name,
        role: invite.role
      });
    } catch (error) {
      console.error('error on partnerController.acceptStaffInvite:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get partner reviews
  getPartnerReviews: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const restaurant = await restaurantServices.find({ where: { owner: userId } });

      if (!restaurant) {
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json([]);
      }

      const reviews = await reviewServices.findAll({
        where: { restaurant: restaurant._id },
        populate: { path: 'user', select: 'name avatar' },
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(reviews);
    } catch (error) {
      console.error('error on partnerController.getPartnerReviews:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get Partner Promos / Coupons
  getPromos: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    try {
      const coupons = await couponServices.findAll({ where: { isActive: true } });
      const normalizedCoupons = (coupons || []).map(c => {
        const discountVal = c.discount ?? c.discountPercent ?? 20;
        const discountType = c.discountType || (c.discountPercent ? 'percentage' : 'percentage');
        const minOrder = c.minOrder ?? c.minOrderValue ?? 199;
        const maxDiscount = c.maxDiscount ?? (discountType === 'flat' ? discountVal : 150);
        return {
          ...c,
          discount: discountVal,
          discountPercent: discountVal,
          discountType,
          minOrder,
          minOrderValue: minOrder,
          maxDiscount,
          description: c.description || (discountType === 'flat' ? `Flat ₹${discountVal} OFF on orders above ₹${minOrder}` : `${discountVal}% OFF up to ₹${maxDiscount}`)
        };
      });
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(normalizedCoupons);
    } catch (err) {
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json([]);
    }
  },

  // Create Partner Promo / Coupon
  createPromo: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { 
      code, 
      type, 
      value, 
      discount, 
      discountPercent, 
      discountType, 
      minOrder, 
      minOrderValue, 
      maxDiscount, 
      description, 
      expiry,
      validTo 
    } = req.body;
    try {
      const promoCode = (code || `PROMO${Math.floor(Math.random() * 1000)}`).toUpperCase();
      const existing = await couponServices.find({ where: { code: promoCode } });
      
      const resolvedType = discountType || type || 'percentage';
      const resolvedDiscountVal = Number(discount) || Number(discountPercent) || Number(value) || 20;
      const resolvedMinOrder = Number(minOrder) || Number(minOrderValue) || 199;
      const resolvedMaxDiscount = Number(maxDiscount) || (resolvedType === 'flat' ? resolvedDiscountVal : 150);
      const resolvedDescription = description || (resolvedType === 'flat' ? `Flat ₹${resolvedDiscountVal} OFF on orders above ₹${resolvedMinOrder}` : `${resolvedDiscountVal}% OFF up to ₹${resolvedMaxDiscount}`);

      const payload = {
        discountPercent: resolvedDiscountVal,
        maxDiscount: resolvedMaxDiscount,
        minOrderValue: resolvedMinOrder,
        validTo: expiry || validTo ? new Date(expiry || validTo) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        isActive: true,
        description: resolvedDescription
      };

      if (existing) {
        const updated = await couponServices.update({
          where: { code: promoCode },
          updateEntity: payload
        });
        const result = {
          ...(updated || {}),
          code: promoCode,
          ...payload,
          discount: resolvedDiscountVal,
          discountType: resolvedType,
          minOrder: resolvedMinOrder
        };
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json(result);
      }

      const coupon = await couponServices.insert({
        code: promoCode,
        ...payload
      });
      const result = {
        ...(coupon || {}),
        code: promoCode,
        ...payload,
        discount: resolvedDiscountVal,
        discountType: resolvedType,
        minOrder: resolvedMinOrder
      };
      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(result);
    } catch (err) {
      console.error('error on partnerController.createPromo:', err);
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json({ error: constants.SOMETHING_WENT_WRONG_TYPE, errorMessage: 'Failed to create promo' });
    }
  }
};

export const {
  getDashboardStats,
  getOrders,
  getMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  updateFoodStock,
  getProfile,
  updateProfile,
  getStaff,
  inviteStaff,
  acceptStaffInvite,
  getPartnerReviews,
  getPromos,
  createPromo
} = partnerController;

export default partnerController;
