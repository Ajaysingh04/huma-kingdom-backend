import reviewServices from '../services/reviewServices.js';
import userServices from '../services/userServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';

export const socialController = {
  // Follow / Unfollow User
  toggleFollowUser: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { userId: targetUserId } = req.body;
    const currentUserId = req.user._id || res.locals.userData?._id;
    let response = {};

    try {
      if (targetUserId?.toString() === currentUserId?.toString()) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = 'You cannot follow yourself.';
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const currentUser = await userServices.findById(currentUserId);
      const targetUser = await userServices.findById(targetUserId);

      if (!targetUser) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = 'User to follow not found.';
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      let following = currentUser.following || [];
      const isFollowing = following.some((id) => id?.toString() === targetUserId?.toString());

      if (isFollowing) {
        following = following.filter((id) => id?.toString() !== targetUserId?.toString());
      } else {
        following.push(targetUserId);
      }

      await userServices.update({
        where: { _id: currentUserId },
        updateEntity: { following }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({
        success: true,
        message: isFollowing ? 'User unfollowed successfully' : 'User followed successfully',
        following
      });
    } catch (error) {
      console.error('error on socialController.toggleFollowUser:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Toggle like on a review
  toggleLikeReview: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { reviewId } = req.body;
    const currentUserId = req.user._id || res.locals.userData?._id;
    let response = {};

    try {
      const review = await reviewServices.findById(reviewId);
      if (!review) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.REVIEW_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      let likes = review.likes || [];
      const hasLiked = likes.some((id) => id?.toString() === currentUserId?.toString());

      if (hasLiked) {
        likes = likes.filter((id) => id?.toString() !== currentUserId?.toString());
      } else {
        likes.push(currentUserId);
      }

      const updated = await reviewServices.update({
        where: { _id: reviewId },
        updateEntity: { likes }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, likes: updated.likes });
    } catch (error) {
      console.error('error on socialController.toggleLikeReview:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Add comment to review
  addCommentToReview: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { reviewId, text } = req.body;
    const currentUserId = req.user._id || res.locals.userData?._id;
    const currentUserName = req.user.name || res.locals.userData?.name || 'User';
    let response = {};

    try {
      const validationResult = await validators.addComment({ text, reviewId });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const review = await reviewServices.findById(reviewId);
      if (!review) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.REVIEW_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      const comments = review.comments || [];
      comments.push({
        user: currentUserId,
        userName: currentUserName,
        text: text.trim(),
        createdAt: new Date()
      });

      const updated = await reviewServices.update({
        where: { _id: reviewId },
        updateEntity: { comments }
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json({ success: true, comments: updated.comments });
    } catch (error) {
      console.error('error on socialController.addCommentToReview:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get social feed
  getSocialFeed: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const reviews = await reviewServices.findAll({
        populate: [
          { path: 'user', select: 'name loyalty avatar' },
          { path: 'restaurant', select: 'name bannerImage' }
        ],
        sort: { createdAt: -1 },
        limit: 25
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ success: true, data: reviews });
    } catch (error) {
      console.error('error on socialController.getSocialFeed:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Create review on social feed
  createSocialReview: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { restaurantId, rating, comment, foodPhoto } = req.body;
    const currentUserId = req.user._id || res.locals.userData?._id;
    let response = {};

    try {
      const validationResult = await validators.addReview({ restaurantId, rating });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const existing = await reviewServices.find({
        where: { user: currentUserId, restaurant: restaurantId }
      });

      if (existing) {
        response.error = constants.DUPLICATE_ACCOUNT_EXIST_ERROR;
        response.errorMessage = constants.REVIEW_EXISTS;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const review = await reviewServices.insert({
        user: currentUserId,
        restaurant: restaurantId,
        rating: Number(rating),
        comment,
        foodPhoto: foodPhoto || '',
        likes: [],
        comments: []
      });

      // Award loyalty coins
      const user = await userServices.findById(currentUserId);
      if (user) {
        const loyalty = user.loyalty || { coins: 0, level: 'Bronze', badges: [] };
        loyalty.coins = (loyalty.coins || 0) + (foodPhoto ? 35 : 20);
        if (!loyalty.badges?.includes('Food Critic')) {
          loyalty.badges = loyalty.badges || [];
          loyalty.badges.push('Food Critic');
        }
        await userServices.update({
          where: { _id: currentUserId },
          updateEntity: { loyalty }
        });
      }

      const populated = await reviewServices.findById(review._id, {
        populate: [
          { path: 'user', select: 'name loyalty avatar' },
          { path: 'restaurant', select: 'name bannerImage' }
        ]
      });

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json({ success: true, data: populated });
    } catch (error) {
      console.error('error on socialController.createSocialReview:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  toggleFollowUser,
  toggleLikeReview,
  addCommentToReview,
  getSocialFeed,
  createSocialReview
} = socialController;

export default socialController;
