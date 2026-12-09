import groupCartServices from '../services/groupCartServices.js';
import foodServices from '../services/foodServices.js';
import languageUtility from '../utilities/languageUtility.js';

export const groupController = {
  // Create a new group cart
  createGroupCart: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { restaurantId } = req.body;
    const userId = req.user._id || res.locals.userData?._id;
    const userName = req.user.name || res.locals.userData?.name || 'User';
    let response = {};

    try {
      if (!restaurantId) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Restaurant ID is required.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const code = Math.random().toString(36).substring(2, 8).toUpperCase();

      const groupCart = await groupCartServices.insert({
        restaurant: restaurantId,
        createdBy: userId,
        code,
        members: [{ user: userId, name: userName }],
        items: [],
        status: 'active'
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json({ success: true, code, data: groupCart });
    } catch (error) {
      console.error('error on groupController.createGroupCart:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Join group cart
  joinGroupCart: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { code } = req.body;
    const userId = req.user._id || res.locals.userData?._id;
    const userName = req.user.name || res.locals.userData?.name || 'User';
    let response = {};

    try {
      const groupCart = await groupCartServices.find({
        where: { code, status: 'active' }
      });

      if (!groupCart) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.GROUP_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const members = groupCart.members || [];
      const isMember = members.some((m) => m.user?.toString() === userId.toString());

      if (!isMember) {
        members.push({ user: userId, name: userName });
        await groupCartServices.update({
          where: { _id: groupCart._id },
          updateEntity: { members }
        });
      }

      const updated = await groupCartServices.findById(groupCart._id, {
        populate: ['items.food', 'members.user']
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, data: updated });
    } catch (error) {
      console.error('error on groupController.joinGroupCart:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Add item to group cart
  addToGroupCart: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { code, foodId, quantity } = req.body;
    const userId = req.user._id || res.locals.userData?._id;
    const userName = req.user.name || res.locals.userData?.name || 'User';
    let response = {};

    try {
      const groupCart = await groupCartServices.find({ where: { code, status: 'active' } });
      if (!groupCart) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.GROUP_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const food = await foodServices.findById(foodId);
      if (!food) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.FOOD_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const items = groupCart.items || [];
      const existingItemIndex = items.findIndex(
        (item) => item.user?.toString() === userId.toString() && item.food?.toString() === foodId.toString()
      );

      if (existingItemIndex > -1) {
        if (quantity <= 0) {
          items.splice(existingItemIndex, 1);
        } else {
          items[existingItemIndex].quantity = quantity;
        }
      } else if (quantity > 0) {
        items.push({
          user: userId,
          userName,
          food: foodId,
          quantity,
          price: food.price
        });
      }

      await groupCartServices.update({
        where: { _id: groupCart._id },
        updateEntity: { items }
      });

      const updated = await groupCartServices.findById(groupCart._id, {
        populate: ['items.food', 'members.user']
      });

      if (global.io) {
        global.io.to(`group_${code}`).emit('groupCartUpdated', updated);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, data: updated });
    } catch (error) {
      console.error('error on groupController.addToGroupCart:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Split bill
  splitBill: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { code } = req.params;
    let response = {};

    try {
      const groupCart = await groupCartServices.find({
        where: { code },
        populate: 'items.food'
      });

      if (!groupCart) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'Group cart not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      let subtotal = 0;
      const userTotals = {};

      groupCart.items?.forEach((item) => {
        const itemCost = item.price * item.quantity;
        subtotal += itemCost;
        const userKey = item.user?.toString() || 'unknown';

        if (!userTotals[userKey]) {
          userTotals[userKey] = {
            userId: item.user,
            userName: item.userName,
            itemsCost: 0,
            items: []
          };
        }
        userTotals[userKey].itemsCost += itemCost;
        userTotals[userKey].items.push({
          name: item.food?.name || 'Dish',
          quantity: item.quantity,
          price: item.price
        });
      });

      const tax = Math.round(subtotal * 0.05);
      const deliveryFee = 40;
      const grandTotal = subtotal + tax + deliveryFee;

      const numMembers = Object.keys(userTotals).length || 1;
      const sharedTax = tax / numMembers;
      const sharedDelivery = deliveryFee / numMembers;

      const splitBreakdown = Object.values(userTotals).map((u) => ({
        userId: u.userId,
        userName: u.userName,
        itemsCost: Math.round(u.itemsCost),
        taxShare: Math.round(sharedTax),
        deliveryShare: Math.round(sharedDelivery),
        memberTotal: Math.round(u.itemsCost + sharedTax + sharedDelivery),
        items: u.items
      }));

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        billDetails: { subtotal, tax, deliveryFee, grandTotal },
        splitBreakdown,
        status: groupCart.status
      });
    } catch (error) {
      console.error('error on groupController.splitBill:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Lock group cart
  lockGroupCart: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { code } = req.body;
    let response = {};

    try {
      const updated = await groupCartServices.update({
        where: { code },
        updateEntity: { status: 'locked' }
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'Group cart not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      if (global.io) {
        global.io.to(`group_${code}`).emit('groupCartLocked', { code });
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, message: constants.GROUP_LOCKED, data: updated });
    } catch (error) {
      console.error('error on groupController.lockGroupCart:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  createGroupCart,
  joinGroupCart,
  addToGroupCart,
  splitBill,
  lockGroupCart
} = groupController;

export default groupController;
