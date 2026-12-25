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
import { SINGLE_VENDOR_RESTAURANT_ID } from '../config/singleVendor.js';

const resolveRestaurantId = async (restaurantId) => {
  if (restaurantId && mongoose.Types.ObjectId.isValid(restaurantId)) {
    const existing = await Restaurant.findById(restaurantId).select('_id');
    if (existing) return existing._id;
  }
  if (SINGLE_VENDOR_RESTAURANT_ID && mongoose.Types.ObjectId.isValid(SINGLE_VENDOR_RESTAURANT_ID)) {
    const fallback = await Restaurant.findById(SINGLE_VENDOR_RESTAURANT_ID).select('_id');
    if (fallback) return fallback._id;
  }
  const anyRest = await Restaurant.findOne({}).select('_id');
  return anyRest?._id || null;
};

const resolveFoodForCartItem = async (item, fallbackRestaurantId) => {
  const rawFoodId = item.foodId || item.food || item._id || item.id;
  if (rawFoodId && mongoose.Types.ObjectId.isValid(rawFoodId)) {
    const found = await foodServices.findById(rawFoodId);
    if (found && found.inStock !== false) return found;
  }
  if (!fallbackRestaurantId) return null;
  if (item.name) {
    const cleanName = String(item.name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const byName = await Food.findOne({
      name: { $regex: `^${cleanName}$`, $options: 'i' },
      restaurant: fallbackRestaurantId,
      inStock: true
    });
    if (byName) return byName;
  }
  return null;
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
      if (!restaurantId) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Please choose an active restaurant from the live menu.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      let subtotal = 0;
      const fingerprintItems = [];
      for (const item of items) {
        const foodItem = await resolveFoodForCartItem(item, restaurantId);
        if (!foodItem) {
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = 'An item in your cart is no longer available.';
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
        const unitPrice = Number(foodItem.price);
        const quantity = Number(item.quantity) || 1;
        subtotal += unitPrice * quantity;
        fingerprintItems.push({ foodId: String(foodItem._id), quantity });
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

      const userId = req.user._id || res.locals.userData?._id;
      let rzpData;
      try {
        rzpData = await paymentUtility.createRazorpayOrder(grandTotal, `intent_${Date.now()}`, {
          userId: String(userId),
          restaurantId: String(restaurantId),
          cartFingerprint: paymentUtility.createCartFingerprint(fingerprintItems)
        });
      } catch (rzpError) {
        const rzpDesc = rzpError?.error?.description || rzpError?.message || 'Razorpay authentication failed';
        console.error('Razorpay intent error:', rzpDesc);
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = `Online payment is unavailable (${rzpDesc}). Please use Cash on Delivery.`;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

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
          street: deliveryAddress.addressLine1 || deliveryAddress.street || deliveryAddress.address || 'Sector 62',
          city: deliveryAddress.city || 'Noida',
          state: deliveryAddress.state || 'UP',
          zipCode: deliveryAddress.zipCode || deliveryAddress.pincode || '201309',
          ...(Array.isArray(deliveryAddress.location?.coordinates) && deliveryAddress.location.coordinates.length === 2
            ? { location: { type: 'Point', coordinates: deliveryAddress.location.coordinates.map(Number) } }
            : deliveryAddress.coordinates?.latitude && deliveryAddress.coordinates?.longitude
              ? { location: { type: 'Point', coordinates: [Number(deliveryAddress.coordinates.longitude), Number(deliveryAddress.coordinates.latitude)] } }
              : {})
        };
      }

      // Payment method normalization
      const normMethod = String(paymentMethod || 'cod').toLowerCase();
      const finalPaymentMethod = ['online', 'card', 'upi', 'razorpay'].includes(normMethod) ? 'online' : 'cod';

      restaurantId = await resolveRestaurantId(restaurantId);
      if (!restaurantId) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Please choose an active restaurant from the live menu.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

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
        const price = Number(foodItem.price);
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
      if (finalPaymentMethod === 'cod' && subtotal < 100) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Cash on Delivery is available only for item subtotals of ₹100 or more.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }
      const codCharge = finalPaymentMethod === 'cod' ? Math.ceil(distance) * 5 : 0;
      const grandTotal = subtotal + deliveryFee + tax + codCharge - discount;
      const userId = req.user._id || res.locals.userData?._id;

      let onlinePaymentVerified = false;
      if (finalPaymentMethod === 'online') {
        try {
          onlinePaymentVerified = Boolean(preVerified) && await paymentUtility.verifyRazorpayPayment(razorpayPaymentDetails, grandTotal, {
            userId: String(userId),
            restaurantId: String(restaurantId),
            cartFingerprint: paymentUtility.createCartFingerprint(dbItems)
          });
        } catch (paymentError) {
          console.error('Razorpay payment verification failed:', paymentError?.message);
        }
        if (!onlinePaymentVerified) {
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = 'Online payment could not be verified. Please retry the payment.';
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
      }

      // Never trust client preVerified in production. Only mark paid after real
      // server-side Razorpay verification.
      const paymentStatus = onlinePaymentVerified ? 'completed' : 'pending';
      const paymentId = onlinePaymentVerified ? razorpayPaymentDetails.razorpay_payment_id : undefined;

      const newOrder = await orderServices.insert({
        user: userId,
        restaurant: restaurantId,
        items: dbItems,
        deliveryAddress: parsedAddress,
        status: 'placed',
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
          { path: 'user', select: 'name phone email' },
          { path: 'items.food', select: 'name image isVeg price' }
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
        select: req.user?.role === 'user' ? '+deliveryOtp' : undefined,
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'restaurant', select: 'name bannerImage description distance deliveryTime address location' },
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
        forbidden = assignedPartnerId !== currentUserId;
      }

      if (forbidden) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = constants.FORBIDDEN;
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      if (req.user?.role === 'user' && !order.deliveryOtp) {
        order.deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
        await orderServices.update({ where: { _id: order._id }, updateEntity: { deliveryOtp: order.deliveryOtp } });
      }

      // Keep each OTP visible only to the party that must use it.
      if (req.user.role === 'user') {
        delete order.handoverOtp;
        if (!['picked_up', 'out_for_delivery', 'out-for-delivery'].includes(order.status)) delete order.deliveryOtp;
      } else delete order.deliveryOtp;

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
        select: '+deliveryOtp',
        populate: [
          { path: 'restaurant', select: 'name bannerImage banner image address rating cuisines' },
          { path: 'items.food', select: 'name price image isVeg' },
          { path: 'deliveryPartner', select: 'name phone' }
        ],
        sort: { createdAt: -1 }
      });

      for (const order of orders) {
        delete order.handoverOtp;
        if (!order.deliveryOtp) {
          order.deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));
          await orderServices.update({
            where: { _id: order._id },
            updateEntity: { deliveryOtp: order.deliveryOtp }
          });
        }
        if (!['picked_up', 'out_for_delivery', 'out-for-delivery'].includes(order.status)) delete order.deliveryOtp;
      }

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
      const restaurants = await restaurantServices.findAll({
        where: {
          $or: [{ owner: userId }, { 'staff.user': userId }]
        }
      });
      const restaurantIds = restaurants.map((r) => r._id);
      if (req.user?.role !== 'admin' && restaurantIds.length === 0) {
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json([]);
      }
      const whereClause = req.user?.role === 'admin' ? {} : { restaurant: { $in: restaurantIds } };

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
            { status: { $in: ['accepted', 'preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up'] }, deliveryPartner: { $exists: false } },
            { status: { $in: ['accepted', 'preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up'] }, deliveryPartner: null }
          ]
        },
        populate: [
          { path: 'restaurant', select: 'name address phone bannerImage coordinates location deliveryAddress' },
          { path: 'user', select: 'name phone' },
          { path: 'items.food', select: 'name image' }
        ],
        sort: { createdAt: -1 }
      });

      const riderOrders = orders.map((order) => {
        const assignedId = String(order.deliveryPartner?._id || order.deliveryPartner || '');
        const isAssignedRider = assignedId === String(userId);
        const canSeeCustomer = isAssignedRider && ['picked_up', 'out_for_delivery', 'out-for-delivery'].includes(order.status);
        if (!canSeeCustomer) delete order.deliveryAddress;
        if (!canSeeCustomer) delete order.user;
        if (!isAssignedRider) delete order.handoverOtp;
        delete order.deliveryOtp;
        return order;
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(riderOrders);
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
    const { status, paymentStatus, deliveryPartnerId, paymentCollectedMethod } = req.body;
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

      if (userRole === 'partner') {
        const restaurants = await restaurantServices.findAll({
          where: {
            $or: [{ owner: currentUserId }, { 'staff.user': currentUserId }]
          }
        });
        const ownsOrderRestaurant = restaurants.some((restaurant) =>
          String(restaurant._id) === String(order.restaurant?._id || order.restaurant)
        );
        if (!ownsOrderRestaurant) {
          response.error = constants.FORBIDDEN_TYPE_ERROR;
          response.errorMessage = 'You can only update orders for your own restaurant.';
          res.statusCode = constants.FORBIDDEN_STATUS_CODE;
          return res.json(response);
        }

        const allowedVendorTransitions = {
          placed: ['accepted', 'cancelled'],
          pending: ['accepted', 'cancelled'],
          confirmed: ['accepted', 'preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up', 'cancelled'],
          accepted: ['preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up', 'cancelled'],
          preparing: ['packed', 'ready', 'ready_for_pickup', 'picked_up', 'cancelled'],
          packed: ['ready', 'ready_for_pickup', 'picked_up', 'cancelled'],
          ready: ['picked_up'],
          ready_for_pickup: ['picked_up']
        };
        if (normalizedStatus && !(allowedVendorTransitions[order.status] || []).includes(normalizedStatus)) {
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = `An order in ${order.status} status cannot be changed to ${normalizedStatus}.`;
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
      }

      if (userRole === 'delivery') {
        const assignedRiderId = order.deliveryPartner?._id || order.deliveryPartner;
        if (assignedRiderId && String(assignedRiderId) !== String(currentUserId)) {
          response.error = constants.FORBIDDEN_TYPE_ERROR;
          response.errorMessage = 'This order has already been assigned to another delivery partner.';
          res.statusCode = constants.FORBIDDEN_STATUS_CODE;
          return res.json(response);
        }
        if (!assignedRiderId && normalizedStatus !== order.status) {
          response.errorMessage = 'Accept this delivery request before updating its status.';
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
        if (normalizedStatus === order.status && ['accepted', 'preparing', 'packed', 'ready', 'ready_for_pickup'].includes(order.status)) {
          if (!assignedRiderId) {
            const claimed = await orderServices.update({
              where: {
                _id: req.params.id,
                status: order.status,
                $or: [{ deliveryPartner: { $exists: false } }, { deliveryPartner: null }]
              },
              updateEntity: { deliveryPartner: currentUserId }
            });
            if (!claimed) {
              response.errorMessage = 'This order was just accepted by another delivery partner.';
              res.statusCode = 409;
              return res.json(response);
            }
            res.statusCode = constants.SUCCESS_STATUS_CODE;
            return res.json(claimed);
          }
          updateEntity.deliveryPartner = currentUserId;
        } else if (normalizedStatus === 'picked_up') {
          const pickupOtp = String(req.body.handoverOtp || '').trim();
          if (!pickupOtp || pickupOtp !== String(order.handoverOtp || '').trim()) {
            response.errorMessage = 'Enter the 4-digit pickup OTP provided by the vendor.';
            res.statusCode = constants.VALIDATION_STATUS_CODE;
            return res.json(response);
          }
          if (!['accepted', 'preparing', 'packed', 'ready', 'ready_for_pickup'].includes(order.status)) {
            response.errorMessage = 'This order is not ready for pickup.';
            res.statusCode = constants.VALIDATION_STATUS_CODE;
            return res.json(response);
          }
          updateEntity.status = 'picked_up';
          updateEntity.deliveryPartner = currentUserId;
        } else if (['out-for-delivery', 'out_for_delivery'].includes(normalizedStatus)) {
          if (order.status !== 'picked_up') {
            response.errorMessage = 'Confirm vendor pickup before starting delivery.';
            res.statusCode = constants.VALIDATION_STATUS_CODE;
            return res.json(response);
          }
          updateEntity.status = normalizedStatus;
          updateEntity.deliveryPartner = currentUserId;
        } else if (normalizedStatus === 'delivered') {
          if (!['picked_up', 'out_for_delivery', 'out-for-delivery'].includes(order.status)) {
            response.errorMessage = 'Order must be picked up before marking delivered.';
            res.statusCode = constants.VALIDATION_STATUS_CODE;
            return res.json(response);
          }
          if (req.body.deliveryOtp) {
            const deliveryOtp = String(req.body.deliveryOtp || '').trim();
            const orderWithDeliveryOtp = await orderServices.findById(req.params.id, { select: '+deliveryOtp' });
            if (orderWithDeliveryOtp?.deliveryOtp && deliveryOtp !== String(orderWithDeliveryOtp.deliveryOtp).trim()) {
              response.errorMessage = 'Enter the 4-digit delivery OTP provided by the customer.';
              res.statusCode = constants.VALIDATION_STATUS_CODE;
              return res.json(response);
            }
          }
          updateEntity.status = 'delivered';
          updateEntity.deliveredAt = new Date();
          updateEntity.deliveryPartner = currentUserId;
        } else {
          response.error = constants.VALIDATION_TYPE_ERROR;
          response.errorMessage = 'This order cannot move to the requested delivery status.';
          res.statusCode = constants.VALIDATION_STATUS_CODE;
          return res.json(response);
        }
      } else if (userRole === 'admin' || userRole === 'partner') {
        if (normalizedStatus === 'picked_up' && userRole === 'partner') {
          const providedOtp = String(req.body.handoverOtp || '').trim();
          if (!providedOtp || (order.handoverOtp && providedOtp !== String(order.handoverOtp).trim())) {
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

      if (userRole === 'delivery' && normalizedStatus === 'delivered' && paymentCollectedMethod) {
        updateEntity.paymentCollectedMethod = paymentCollectedMethod;
      }

      const updateWhere = userRole === 'delivery'
        ? { _id: req.params.id, status: order.status, deliveryPartner: currentUserId }
        : { _id: req.params.id };
      const updatedOrder = await orderServices.update({
        where: updateWhere,
        updateEntity
      });

      if (!updatedOrder) {
        response.errorMessage = 'This order changed while you were updating it. Refresh and try again.';
        res.statusCode = 409;
        return res.json(response);
      }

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
        if (updatedOrder.status === 'accepted' && order.status !== 'accepted' && !updatedOrder.deliveryPartner) {
          global.io.to('delivery_partners').emit('newOrderAvailable', updatedOrder);
        } else if (['packed', 'preparing', 'ready', 'ready_for_pickup'].includes(updatedOrder.status) && !updatedOrder.deliveryPartner) {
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
      const userId = req.user?._id || res.locals.userData?._id;
      const order = await orderServices.findById(orderId);
      if (!order) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.ORDER_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const assignedRiderId = order.deliveryPartner?._id || order.deliveryPartner;
      if (String(assignedRiderId || '') !== String(userId || '')) {
        response.error = constants.FORBIDDEN_TYPE_ERROR;
        response.errorMessage = 'Only the delivery partner assigned to this order can update its location.';
        res.statusCode = constants.FORBIDDEN_STATUS_CODE;
        return res.json(response);
      }

      const latitude = Number(lat);
      const longitude = Number(lng);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'Valid latitude and longitude are required.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const updated = await orderServices.update({
        where: { _id: orderId, deliveryPartner: userId },
        updateEntity: {
          deliveryCoordinates: { lat: latitude, lng: longitude }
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
