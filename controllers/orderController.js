import mongoose from 'mongoose';
import orderServices from '../services/orderServices.js';
import foodServices from '../services/foodServices.js';
import restaurantServices from '../services/restaurantServices.js';
import couponServices from '../services/couponServices.js';
import paymentUtility from '../utilities/paymentUtility.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Restaurant from '../models/Restaurant.js';
import Food from '../models/Food.js';
import { sendExpoPushNotification } from '../utilities/pushNotificationUtility.js';

const resolveRestaurantId = async (restaurantId) => {
  if (restaurantId && mongoose.Types.ObjectId.isValid(restaurantId)) {
    const existing = await Restaurant.findById(restaurantId).select('_id');
    if (existing) return existing._id;
  }
  const humaStore = await Restaurant.findOne({ name: /Huma/i }).select('_id');
  if (humaStore) return humaStore._id;
  const anyRest = await Restaurant.findOne({}).select('_id');
  return anyRest?._id || new mongoose.Types.ObjectId();
};

const resolveFoodForCartItem = async (item, fallbackRestaurantId) => {
  const rawFoodId = item.foodId || item.food || item._id || item.id;
  if (rawFoodId && mongoose.Types.ObjectId.isValid(rawFoodId)) {
    const found = await foodServices.findById(rawFoodId);
    if (found) return found;
  }
  if (item.name) {
    const cleanName = String(item.name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const byName = await Food.findOne({ name: { $regex: cleanName, $options: 'i' } });
    if (byName) return byName;
  }
  if (fallbackRestaurantId && mongoose.Types.ObjectId.isValid(fallbackRestaurantId)) {
    const byRest = await Food.findOne({ restaurant: fallbackRestaurantId });
    if (byRest) return byRest;
  }
  return await Food.findOne({});
};

export const orderController = {
  // Create Razorpay intent for checkout calculation
  createRazorpayIntent: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let { restaurantId, items, paymentMethod, couponCode } = req.body;
    let response = {};

    try {
      const validationResult = await validators.razorpayIntent({ items });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      restaurantId = await resolveRestaurantId(restaurantId);

      let subtotal = 0;
      for (const item of items) {
        const foodItem = await resolveFoodForCartItem(item, restaurantId);
        if (!foodItem) {
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = 'An item in your cart is no longer available.';
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
        const unitPrice = Number(item.price) > 0 ? Number(item.price) : Number(foodItem.price);
        subtotal += unitPrice * (Number(item.quantity) || 1);
      }

      let discount = 0;
      if (couponCode) {
        const coupon = await couponServices.find({
          where: { code: couponCode.toUpperCase(), isActive: true }
        });
        if (coupon) {
          const now = new Date();
          if (now >= new Date(coupon.validFrom) && now <= new Date(coupon.validTo) && subtotal >= (coupon.minOrderValue || 0)) {
            discount = Math.round((subtotal * coupon.discountPercent) / 100);
            if (coupon.maxDiscount && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
          }
        }
      }

      let distance = 2.5;
      if (restaurantId && mongoose.Types.ObjectId.isValid(restaurantId)) {
        const restaurant = await restaurantServices.findById(restaurantId);
        if (restaurant) distance = restaurant.distance || 2.5;
      }

      const deliveryFee = subtotal >= 500 ? 0 : 40;
      const tax = Math.round(subtotal * 0.05);
      const codCharge = paymentMethod === 'cod' ? Math.ceil(distance) * 5 : 0;
      const grandTotal = subtotal + deliveryFee + tax + codCharge - discount;

      const rzpData = await paymentUtility.createRazorpayOrder(grandTotal, `intent_${Date.now()}`);

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        ...rzpData,
        grandTotal,
        subtotal,
        discount,
        tax,
        deliveryFee,
        codCharge
      });
    } catch (error) {
      console.error('error on orderController.createRazorpayIntent:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Place a new order
  createOrder: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let {
      restaurantId,
      items,
      deliveryAddress,
      paymentMethod,
      couponCode,
      preVerified,
      razorpayPaymentDetails
    } = req.body;
    let response = {};

    try {
      const validationResult = await validators.createOrder({ items, deliveryAddress, paymentMethod });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Address normalization
      let parsedAddress = {};
      if (typeof deliveryAddress === 'string') {
        parsedAddress = {
          street: deliveryAddress,
          city: 'Indore',
          state: 'MP',
          zipCode: '452001'
        };
      } else if (typeof deliveryAddress === 'object' && deliveryAddress !== null) {
        parsedAddress = {
          street: deliveryAddress.street || deliveryAddress.addressLine1 || deliveryAddress.address || 'Sector 62',
          city: deliveryAddress.city || 'Noida',
          state: deliveryAddress.state || 'UP',
          zipCode: deliveryAddress.zipCode || deliveryAddress.pincode || '201309'
        };
      }

      // Payment method normalization
      const normMethod = String(paymentMethod || 'cod').toLowerCase();
      const finalPaymentMethod = ['online', 'card', 'upi', 'razorpay'].includes(normMethod) ? 'online' : 'cod';

      restaurantId = await resolveRestaurantId(restaurantId);

      let subtotal = 0;
      const dbItems = [];

      for (const item of items) {
        const itemQuantity = Number(item.quantity) || 1;
        const foodItem = await resolveFoodForCartItem(item, restaurantId);
        if (!foodItem) {
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = 'An item in your cart is no longer available.';
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
        const price = Number(item.price) > 0 ? Number(item.price) : Number(foodItem.price);
        subtotal += price * itemQuantity;
        dbItems.push({
          food: foodItem._id,
          quantity: itemQuantity,
          price: price
        });
      }

      let discount = 0;
      let couponAppliedId = null;

      if (couponCode) {
        const coupon = await couponServices.find({
          where: { code: String(couponCode).toUpperCase(), isActive: true }
        });
        if (coupon) {
          const now = new Date();
          if (now >= new Date(coupon.validFrom) && now <= new Date(coupon.validTo) && subtotal >= (coupon.minOrderValue || 0)) {
            discount = Math.round((subtotal * coupon.discountPercent) / 100);
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
              discount = coupon.maxDiscount;
            }
            couponAppliedId = coupon._id;
          }
        }
      }

      let distance = 2.5;
      if (mongoose.Types.ObjectId.isValid(restaurantId)) {
        const restaurant = await restaurantServices.findById(restaurantId);
        if (restaurant) distance = restaurant.distance || 2.5;
      }

      const deliveryFee = subtotal >= 500 ? 0 : 40;
      const tax = Math.round(subtotal * 0.05);
      const codCharge = finalPaymentMethod === 'cod' ? Math.ceil(distance) * 5 : 0;
      const grandTotal = subtotal + deliveryFee + tax + codCharge - discount;

      const userId = req.user._id || res.locals.userData?._id;
      // Never trust client preVerified in production. Only mark paid after real
      // server-side Razorpay verification (verifyPayment). Demo paid is allowed
      // only in non-production with ALLOW_DEMO_TOKENS=true.
      const allowDemoPay = process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEMO_TOKENS === 'true';
      const paymentStatus = (finalPaymentMethod === 'cod' || !preVerified || !allowDemoPay) ? 'pending' : 'paid';
      const paymentId = (preVerified && allowDemoPay) ? (razorpayPaymentDetails?.razorpay_payment_id || `rzp_mock_${Date.now()}`) : undefined;

      const newOrder = await orderServices.insert({
        user: userId,
        restaurant: restaurantId,
        items: dbItems,
        deliveryAddress: parsedAddress,
        status: 'confirmed',
        billDetails: {
          subtotal,
          deliveryFee,
          tax,
          codCharge,
          discount,
          grandTotal
        },
        couponApplied: couponAppliedId,
        paymentDetails: {
          method: finalPaymentMethod,
          status: paymentStatus,
          gateway: finalPaymentMethod === 'cod' ? 'none' : 'razorpay',
          paymentId
        }
      });

      if (!newOrder) {
        response.error = constants.SOMETHING_WENT_WRONG_TYPE;
        response.errorMessage = constants.SOMETHING_WENT_WRONG;
        res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
        return res.json(response);
      }

      // Populate order for realtime broadcasting and response
      const populatedOrder = await orderServices.findById(newOrder._id, {
        populate: [
          { path: 'restaurant', select: 'name distance owner bannerImage' },
          { path: 'user', select: 'name phone email' }
        ]
      });

      // Save notification record for restaurant partner
      try {
        await Notification.create({
          user: populatedOrder?.restaurant?.owner || undefined,
          restaurant: populatedOrder?.restaurant?._id || restaurantId,
          order: newOrder._id,
          title: '🔔 New Order Received!',
          message: `Order #${newOrder._id.toString().slice(-6).toUpperCase()} received for ₹${grandTotal}. Tap to accept & start preparation.`,
          type: 'order',
          data: {
            orderId: newOrder._id,
            grandTotal,
            itemsCount: dbItems.length,
            sound: 'order_alert'
          }
        });

        // Collect push tokens for owner and staff
        const pushTokens = [];
        const ownerId = populatedOrder?.restaurant?.owner?._id || populatedOrder?.restaurant?.owner;
        if (ownerId) {
          const ownerUser = await User.findById(ownerId).select('pushToken');
          if (ownerUser?.pushToken) pushTokens.push(ownerUser.pushToken);
        }
        if (populatedOrder?.restaurant?._id) {
          const restDoc = await Restaurant.findById(populatedOrder.restaurant._id).select('pushToken fcmToken staff');
          if (restDoc?.pushToken) pushTokens.push(restDoc.pushToken);
          if (restDoc?.fcmToken && !pushTokens.includes(restDoc.fcmToken)) pushTokens.push(restDoc.fcmToken);
          if (Array.isArray(restDoc?.staff)) {
            const staffUserIds = restDoc.staff.map(s => s.user).filter(Boolean);
            if (staffUserIds.length > 0) {
              const staffUsers = await User.find({ _id: { $in: staffUserIds } }).select('pushToken');
              staffUsers.forEach(u => {
                if (u.pushToken && !pushTokens.includes(u.pushToken)) pushTokens.push(u.pushToken);
              });
            }
          }
        }

        // Also broadcast push notification to all partner devices with registered tokens
        if (pushTokens.length > 0) {
          sendExpoPushNotification({
            pushTokens,
            title: '🔔 NEW ORDER RECEIVED!',
            body: `Order #${newOrder._id.toString().slice(-6).toUpperCase()} received for ₹${grandTotal}. Tap to accept!`,
            data: {
              orderId: newOrder._id.toString(),
              type: 'order',
              grandTotal,
              itemsCount: dbItems.length
            },
            sound: 'default',
            channelId: 'restaurant-orders'
          }).catch(err => console.log('Push dispatch note:', err?.message));
        }
      } catch (notifErr) {
        console.error('Failed to save or send order notification:', notifErr);
      }

      if (global.io) {
        global.io.to('delivery_partners').emit('newOrderAvailable', populatedOrder);
        global.io.emit('newOrderReceived', populatedOrder);

        if (populatedOrder?.restaurant?._id) {
          global.io.to(`restaurant_${populatedOrder.restaurant._id.toString()}`).emit('newOrderReceived', populatedOrder);
        }
        if (populatedOrder?.restaurant?.owner) {
          global.io.to(`partner_${populatedOrder.restaurant.owner.toString()}`).emit('newOrderReceived', populatedOrder);
          global.io.emit(`newOrderPartner_${populatedOrder.restaurant.owner.toString()}`, populatedOrder);
        }
      }

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json({ order: populatedOrder || newOrder, message: constants.ORDER_CREATED });
    } catch (error) {
      console.error('error on orderController.createOrder:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get order by ID
  getOrderById: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      if (!req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const order = await orderServices.findById(req.params.id, {
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'restaurant', select: 'name bannerImage description distance deliveryTime' },
          { path: 'items.food', select: 'name image isVeg' },
          { path: 'deliveryPartner', select: 'name phone' }
        ]
      });

      if (!order) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const currentUserId = (req.user._id || res.locals.userData?._id)?.toString();
      const orderUserId = (order.user?._id || order.user)?.toString();
      const orderRestaurantId = (order.restaurant?._id || order.restaurant)?.toString();
      const partnerRestaurantId = (req.user.restaurant?._id || req.user.restaurant)?.toString();
      const assignedPartnerId = (order.deliveryPartner?._id || order.deliveryPartner)?.toString();

      let forbidden = false;
      if (req.user.role === 'user') {
        forbidden = orderUserId !== currentUserId;
      } else if (req.user.role === 'partner') {
        // Partner may only view orders of their own restaurant (when known)
        forbidden = !!partnerRestaurantId && orderRestaurantId !== partnerRestaurantId;
      } else if (req.user.role === 'delivery') {
        // Delivery may only view orders assigned to them
        forbidden = !!assignedPartnerId && assignedPartnerId !== currentUserId;
      }

      if (forbidden) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.FORBIDDEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(order);
    } catch (error) {
      console.error('error on orderController.getOrderById:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get customer orders
  getMyOrders: async (req, res) => {
    const myLang = res.locals?.language || 'en';
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user?._id || req.user?.id || res.locals?.userData?._id || res.locals?.userData?.id;
      if (!userId) {
        return res.status(401).json({
          error: constants.UNAUTHORIZED_TYPE_ERROR || 'UNAUTHORIZED',
          message: 'User authentication required'
        });
      }

      const orders = await orderServices.findAll({
        where: { user: userId },
        populate: [
          { path: 'restaurant', select: 'name bannerImage banner image address rating cuisines' },
          { path: 'items.food', select: 'name price image isVeg' }
        ],
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE || 200;
      return res.json(orders || []);
    } catch (error) {
      console.error('error on orderController.getMyOrders:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE || 'SERVER_ERROR';
      response.errorMessage = constants.SOMETHING_WENT_WRONG || error.message;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE || 500;
      return res.json(response);
    }
  },

  // Get all orders (Admin only)
  getAllOrders: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const orders = await orderServices.findAll({
        populate: [
          { path: 'restaurant', select: 'name bannerImage' },
          { path: 'user', select: 'name email phone' }
        ],
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(orders);
    } catch (error) {
      console.error('error on orderController.getAllOrders:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get Partner orders
  getPartnerOrders: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const userEmail = (req.user?.email || res.locals.userData?.email || '').toLowerCase();
      const restaurants = await restaurantServices.findAll({
        where: {
          $or: [{ owner: userId }, { 'staff.user': userId }]
        }
      });
      const restaurantIds = restaurants.map((r) => r._id);

      const whereClause = (restaurantIds.length === 0 || userEmail === 'huma@vendor.com')
        ? {}
        : { restaurant: { $in: restaurantIds } };

      const orders = await orderServices.findAll({
        where: whereClause,
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'restaurant', select: 'name address phone' },
          { path: 'deliveryPartner', select: 'name phone' },
          { path: 'items.food', select: 'name image isVeg' }
        ],
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(orders);
    } catch (error) {
      console.error('error on orderController.getPartnerOrders:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get Assigned orders for Delivery Partner
  getAssignedOrders: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const orders = await orderServices.findAll({
        where: {
          $or: [
            { deliveryPartner: userId },
            { status: { $in: ['accepted', 'confirmed', 'preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up'] }, deliveryPartner: { $exists: false } },
            { status: { $in: ['accepted', 'confirmed', 'preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up'] }, deliveryPartner: null }
          ]
        },
        populate: [
          { path: 'restaurant', select: 'name address phone bannerImage coordinates location deliveryAddress' },
          { path: 'user', select: 'name phone' },
          { path: 'items.food', select: 'name image' }
        ],
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(orders);
    } catch (error) {
      console.error('error on orderController.getAssignedOrders:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update order status
  updateOrderStatus: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { status, paymentStatus, deliveryPartnerId } = req.body;
    let response = {};

    try {
      const order = await orderServices.findById(req.params.id);
      if (!order) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const updateEntity = {};
      const userRole = req.user?.role || res.locals.userData?.role;
      const currentUserId = req.user?._id || res.locals.userData?._id;

      let normalizedStatus = status;

      if (userRole === 'delivery') {
        if (['picked_up', 'out-for-delivery', 'out_for_delivery', 'delivered', 'packed', 'ready'].includes(normalizedStatus)) {
          updateEntity.status = normalizedStatus;
          if (normalizedStatus === 'delivered') updateEntity.deliveredAt = new Date();
        }
        if (!order.deliveryPartner) {
          updateEntity.deliveryPartner = currentUserId;
        }
      } else if (userRole === 'admin' || userRole === 'partner') {
        if (normalizedStatus === 'picked_up' && req.body.handoverOtp && order.handoverOtp) {
          if (String(req.body.handoverOtp).trim() !== String(order.handoverOtp).trim()) {
            response.error = constants.VALIDATION_TYPE_ERROR;
            response.errorMessage = 'Invalid Handover OTP. Please ask the Delivery Rider for the correct 4-digit OTP.';
            res.statusCode = constants.VALIDATION_STATUS_CODE;
            return res.json(response);
          }
        }
        if (normalizedStatus) {
          updateEntity.status = normalizedStatus;
          if (normalizedStatus === 'delivered') updateEntity.deliveredAt = new Date();
        }
        if (paymentStatus) updateEntity['paymentDetails.status'] = paymentStatus;
        if (deliveryPartnerId) updateEntity.deliveryPartner = deliveryPartnerId;
      }

      const updatedOrder = await orderServices.update({
        where: { _id: req.params.id },
        updateEntity
      });

      if (global.io) {
        global.io.to(`order_${updatedOrder._id}`).emit('orderStatusUpdated', {
          orderId: updatedOrder._id,
          status: updatedOrder.status,
          paymentStatus: updatedOrder.paymentDetails?.status,
          deliveryPartner: updatedOrder.deliveryPartner
        });
        global.io.emit('adminOrderUpdate', {
          orderId: updatedOrder._id,
          status: updatedOrder.status,
          paymentStatus: updatedOrder.paymentDetails?.status
        });
        if (['packed', 'preparing', 'ready'].includes(updatedOrder.status) && !updatedOrder.deliveryPartner) {
          global.io.to('delivery_partners').emit('newOrderAvailable', updatedOrder);
        }
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updatedOrder);
    } catch (error) {
      console.error('error on orderController.updateOrderStatus:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Update delivery driver live coordinates
  updateDeliveryCoordinates: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { orderId, lat, lng } = req.body;
    let response = {};

    try {
      const updated = await orderServices.update({
        where: { _id: orderId },
        updateEntity: {
          deliveryCoordinates: { lat: parseFloat(lat), lng: parseFloat(lng) }
        }
      });

      if (!updated) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      if (global.io) {
        global.io.to(`order_${orderId}`).emit('coordinatesUpdated', {
          orderId,
          coordinates: updated.deliveryCoordinates
        });
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.COORDINATES_UPDATED });
    } catch (error) {
      console.error('error on orderController.updateDeliveryCoordinates:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Cancel order
  cancelOrder: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const order = await orderServices.findById(req.params.id);
      if (!order) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const currentUserId = (req.user._id || res.locals.userData?._id)?.toString();
      const orderUserId = (order.user?._id || order.user)?.toString();

      if (orderUserId !== currentUserId) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.FORBIDDEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      if (['out-for-delivery', 'delivered', 'cancelled'].includes(order.status)) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = `${constants.CANNOT_CANCEL_ORDER} (${order.status})`;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const updateEntity = { status: 'cancelled' };
      if (order.paymentDetails?.method !== 'cod' && ['paid', 'completed'].includes(order.paymentDetails?.status)) {
        updateEntity['paymentDetails.status'] = 'refund_requested';
      }

      const updated = await orderServices.update({
        where: { _id: req.params.id },
        updateEntity
      });

      if (global.io) {
        global.io.to(`order_${updated._id}`).emit('orderStatusUpdated', {
          orderId: updated._id,
          status: updated.status,
          paymentStatus: updated.paymentDetails?.status
        });
        global.io.emit('adminOrderUpdate', {
          orderId: updated._id,
          status: updated.status,
          paymentStatus: updated.paymentDetails?.status
        });
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updated);
    } catch (error) {
      console.error('error on orderController.cancelOrder:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Request refund for cancelled order
  requestRefund: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const order = await orderServices.findById(req.params.id);
      if (!order) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      if (order.status !== 'cancelled') {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Order must be cancelled before requesting refund.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const updated = await orderServices.update({
        where: { _id: req.params.id },
        updateEntity: { 'paymentDetails.status': 'refund_requested' }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(updated);
    } catch (error) {
      console.error('error on orderController.requestRefund:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Verify Razorpay payment
  verifyPayment: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    let response = {};

    try {
      const isValid = paymentUtility.verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
      if (!isValid) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = constants.PAYMENT_SIGNATURE_INVALID;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      // Ensure the order exists and belongs to the authenticated user
      const order = await orderServices.findById(orderId);
      if (!order) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }
      const currentUserId = (req.user._id || res.locals.userData?._id)?.toString();
      const orderUserId = (order.user?._id || order.user)?.toString();
      if (orderUserId !== currentUserId) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.FORBIDDEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      const updated = await orderServices.update({
        where: { _id: orderId },
        updateEntity: {
          'paymentDetails.status': 'completed',
          'paymentDetails.paymentId': razorpay_payment_id
        }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.PAYMENT_VERIFIED, order: updated });
    } catch (error) {
      console.error('error on orderController.verifyPayment:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  createRazorpayIntent,
  createOrder,
  getOrderById,
  getMyOrders,
  getAllOrders,
  getPartnerOrders,
  getAssignedOrders,
  updateOrderStatus,
  updateDeliveryCoordinates,
  cancelOrder,
  requestRefund,
  verifyPayment
} = orderController;

export default orderController;
