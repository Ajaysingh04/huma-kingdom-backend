import express from 'express';
import aiController from '../controllers/aiController.js';
import groupController from '../controllers/groupController.js';
import rewardsController from '../controllers/rewardsController.js';
import socialController from '../controllers/socialController.js';
import userServices from '../services/userServices.js';
import languageMiddleware from '../middleware/languageMiddleware.js';
import tokenMiddleware from '../middleware/tokenMiddleware.js';

const router = express.Router();

// AI & Recommendations
router.get('/ai/recommendations', [languageMiddleware, tokenMiddleware], aiController.getAIRecommendations);
router.get('/ai/filter', [languageMiddleware], aiController.getFilteredFoods);
router.get('/ai/surprise', [languageMiddleware], aiController.getSurpriseFood);
router.post('/ai/chatbot', [languageMiddleware, tokenMiddleware], aiController.handleChatBot);

// Group Ordering
router.post('/group/create', [languageMiddleware, tokenMiddleware], groupController.createGroupCart);
router.post('/group/join', [languageMiddleware, tokenMiddleware], groupController.joinGroupCart);
router.post('/group/add', [languageMiddleware, tokenMiddleware], groupController.addToGroupCart);
router.get('/group/split/:code', [languageMiddleware, tokenMiddleware], groupController.splitBill);
router.post('/group/lock', [languageMiddleware, tokenMiddleware], groupController.lockGroupCart);

// Rewards & Spin Wheel
router.post('/rewards/spin', [languageMiddleware, tokenMiddleware], rewardsController.spinWheel);
router.get('/rewards/info', [languageMiddleware, tokenMiddleware], rewardsController.getRewardsInfo);

// Social Features
router.post('/social/follow', [languageMiddleware, tokenMiddleware], socialController.toggleFollowUser);
router.post('/social/like', [languageMiddleware, tokenMiddleware], socialController.toggleLikeReview);
router.post('/social/comment', [languageMiddleware, tokenMiddleware], socialController.addCommentToReview);
router.get('/social/feed', [languageMiddleware], socialController.getSocialFeed);
router.post('/social/review', [languageMiddleware, tokenMiddleware], socialController.createSocialReview);

// Pro Subscription Plan
router.post('/subscription/subscribe', [languageMiddleware, tokenMiddleware], async (req, res) => {
  try {
    const userId = req.user._id || res.locals.userData?._id;
    const user = await userServices.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const expireDate = new Date();
    expireDate.setDate(expireDate.getDate() + 30);

    const loyalty = user.loyalty || { coins: 0, badges: [] };
    const badges = loyalty.badges || [];
    if (!badges.includes('Pro Member')) badges.push('Pro Member');

    const updated = await userServices.update({
      where: { _id: userId },
      updateEntity: {
        subscription: {
          plan: 'monthly_premium',
          expiresAt: expireDate
        },
        'loyalty.badges': badges
      }
    });

    res.status(200).json({
      success: true,
      message: 'Subscribed to Appsica Pro successfully!',
      subscription: updated.subscription
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
