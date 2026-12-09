import foodServices from '../services/foodServices.js';
import orderServices from '../services/orderServices.js';
import couponServices from '../services/couponServices.js';
import userServices from '../services/userServices.js';
import languageUtility from '../utilities/languageUtility.js';

export const aiController = {
  // Get AI personalized food recommendations
  getAIRecommendations: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const userId = req.user._id || res.locals.userData?._id;
      const user = await userServices.findById(userId, { populate: 'wishlist' });
      const searchTerms = user?.searchHistory || [];

      // Find previous delivered orders to understand user palate
      const prevOrders = await orderServices.findAll({
        where: { user: userId, status: 'delivered' },
        populate: 'items.food',
        limit: 5
      });

      let favoriteCategories = [];
      prevOrders.forEach((order) => {
        order.items?.forEach((item) => {
          if (item.food?.category) {
            favoriteCategories.push(item.food.category.toString());
          }
        });
      });
      favoriteCategories = [...new Set(favoriteCategories)];

      let basedOnOrders = [];
      if (favoriteCategories.length > 0) {
        basedOnOrders = await foodServices.findAll({
          where: { category: { $in: favoriteCategories }, inStock: true },
          limit: 5
        });
      } else {
        basedOnOrders = await foodServices.findAll({
          where: { rating: { $gte: 4 }, inStock: true },
          limit: 5
        });
      }

      let recommendedForYou = [];
      if (searchTerms.length > 0) {
        const regexQueries = searchTerms.map((term) => new RegExp(term, 'i'));
        recommendedForYou = await foodServices.findAll({
          where: {
            $or: [{ name: { $in: regexQueries } }, { description: { $in: regexQueries } }],
            inStock: true
          },
          limit: 5
        });
      }

      if (recommendedForYou.length < 3) {
        const extra = await foodServices.findAll({
          where: {
            _id: { $nin: recommendedForYou.map((f) => f._id) },
            rating: { $gte: 4 },
            inStock: true
          },
          limit: 5 - recommendedForYou.length
        });
        recommendedForYou = [...recommendedForYou, ...extra];
      }

      const youMayLike = await foodServices.findAll({
        where: { rating: { $gte: 4.5 }, inStock: true },
        limit: 5
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        basedOnOrders,
        recommendedForYou,
        youMayLike
      });
    } catch (error) {
      console.error('error on aiController.getAIRecommendations:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Filter foods by mood and dietary goals
  getFilteredFoods: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { mood, dietGoal } = req.query;
    let response = {};

    try {
      let filter = { inStock: true };
      if (mood) filter.mood = { $in: [mood] };
      if (dietGoal) filter.dietGoal = { $in: [dietGoal] };

      const foods = await foodServices.findAll({
        where: filter,
        populate: ['restaurant', 'category']
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, count: foods.length, data: foods });
    } catch (error) {
      console.error('error on aiController.getFilteredFoods:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // "I Can't Decide" - Surprise Food Recommender
  getSurpriseFood: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const allInStock = await foodServices.findAll({
        where: { inStock: true },
        populate: ['restaurant', 'category']
      });

      if (allInStock.length === 0) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'No available food items found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const randomIndex = Math.floor(Math.random() * allInStock.length);
      const randomFood = allInStock[randomIndex];

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, data: randomFood });
    } catch (error) {
      console.error('error on aiController.getSurpriseFood:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // AI Assistant Chatbot
  handleChatBot: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { message } = req.body;
    const userId = req.user._id || res.locals.userData?._id;
    const cleanMsg = (message || '').toLowerCase().trim();

    try {
      // 1. ADD TO CART / ORDER INTENT
      if (cleanMsg.startsWith('add ') || cleanMsg.startsWith('order ') || cleanMsg.includes('to cart')) {
        let searchItem = cleanMsg
          .replace(/add /g, '')
          .replace(/order /g, '')
          .replace(/to cart/g, '')
          .replace(/please/g, '')
          .trim();

        if (searchItem) {
          const regex = new RegExp(searchItem, 'i');
          const foodItem = await foodServices.find({
            where: { $or: [{ name: regex }, { description: regex }], inStock: true },
            populate: 'restaurant'
          });

          if (foodItem) {
            res.statusCode = constants.SUCCESS_STATUS_CODE;
            return res.json({
              reply: `I found **${foodItem.name}** for ₹${foodItem.price}. I've added it to your cart! 🛒`,
              action: 'ADD_TO_CART',
              payload: {
                id: foodItem._id,
                name: foodItem.name,
                price: foodItem.price,
                image: foodItem.image,
                isVeg: foodItem.isVeg,
                resId: foodItem.restaurant?._id || 'res-default',
                resName: foodItem.restaurant?.name || 'Appsica Kitchen'
              }
            });
          }
        }
      }

      // 2. ORDER STATUS INTENT
      if (cleanMsg.includes('order') || cleanMsg.includes('status') || cleanMsg.includes('track') || cleanMsg.includes('where')) {
        const latestOrder = await orderServices.find({
          where: { user: userId },
          populate: 'restaurant',
          sort: { createdAt: -1 }
        });

        if (!latestOrder) {
          res.statusCode = constants.SUCCESS_STATUS_CODE;
          return res.json({
            reply: "You haven't placed any orders yet. Would you like me to recommend some delicious options to get started?"
          });
        }

        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json({
          reply: `Your latest order from **${latestOrder.restaurant?.name || 'Restaurant'}** is currently **${latestOrder.status.toUpperCase()}**.\n- Total bill: ₹${latestOrder.billDetails?.grandTotal}\n- Order placed: ${new Date(latestOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\n\nLet me know if you want to track it on the map!`
        });
      }

      // 3. COUPON QUERY INTENT
      if (cleanMsg.includes('coupon') || cleanMsg.includes('code') || cleanMsg.includes('discount') || cleanMsg.includes('offer')) {
        const coupons = await couponServices.findAll({
          where: { isActive: true },
          limit: 3
        });

        if (coupons.length === 0) {
          res.statusCode = constants.SUCCESS_STATUS_CODE;
          return res.json({
            reply: "We don't have active coupon codes right now, but check out the Spin & Win wheel in your Rewards Dashboard to unlock instant discounts!"
          });
        }

        const couponList = coupons
          .map((c) => `- **${c.code}**: Get ${c.discountPercent}% OFF on orders above ₹${c.minOrderValue || 0}`)
          .join('\n');

        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json({
          reply: `Here are active discount coupons available for checkout:\n\n${couponList}`
        });
      }

      // 4. RECOMMENDATION QUERY INTENT
      if (cleanMsg.includes('recommend') || cleanMsg.includes('suggest') || cleanMsg.includes('eat') || cleanMsg.includes('food') || cleanMsg.includes('hungry')) {
        const topDishes = await foodServices.findAll({
          where: { rating: { $gte: 4.5 }, inStock: true },
          limit: 3
        });

        const list = topDishes.map((f) => `- **${f.name}** (₹${f.price})`).join('\n');
        res.statusCode = constants.SUCCESS_STATUS_CODE;
        return res.json({
          reply: `Here are top rated recommendations:\n\n${list}\n\nYou can also use the Food Mood Selector on the Homepage!`
        });
      }

      // 5. DEFAULT BOT RESPONSE
      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        reply: "Hi! I am **BiteBot**, your Appsica AI Assistant. 🍔\n\nI can help you with:\n- Checking your **Order Status** (type 'where is my order')\n- Recommending **popular dishes** (type 'suggest some food')\n- Finding active **coupon codes** (type 'any discounts available')\n\nHow can I assist you today?"
      });
    } catch (error) {
      console.error('error on aiController.handleChatBot:', error);
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json({ reply: 'Sorry, I ran into an issue answering your question.' });
    }
  }
};

export const {
  getAIRecommendations,
  getFilteredFoods,
  getSurpriseFood,
  handleChatBot
} = aiController;

export default aiController;
