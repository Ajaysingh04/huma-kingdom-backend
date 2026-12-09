import reviewServices from '../services/reviewServices.js';
import restaurantServices from '../services/restaurantServices.js';
import userServices from '../services/userServices.js';
import validators from '../validators/index.js';
import languageUtility from '../utilities/languageUtility.js';

export const reviewController = {
  // Add a review
  addReview: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    const { restaurantId, rating, comment, foodPhoto } = req.body;
    let response = {};

    try {
      const validationResult = await validators.addReview({ restaurantId, rating });
      if (validationResult?.error) {
        response.error = constants.VALIDATION_TYPE_ERROR;
        response.errorMessage = validationResult.errorMessage;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const userId = req.user._id || res.locals.userData?._id;
      const existing = await reviewServices.find({
        where: { user: userId, restaurant: restaurantId }
      });

      if (existing) {
        response.error = constants.DUPLICATE_ACCOUNT_EXIST_ERROR;
        response.errorMessage = constants.REVIEW_EXISTS;
        res.statusCode = constants.VALIDATION_STATUS_CODE;
        return res.json(response);
      }

      const review = await reviewServices.insert({
        user: userId,
        restaurant: restaurantId,
        rating: Number(rating),
        comment,
        foodPhoto: foodPhoto || ''
      });

      // Recalculate restaurant rating
      const allReviews = await reviewServices.findAll({ where: { restaurant: restaurantId } });
      if (allReviews.length > 0) {
        const avgRating = (allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length).toFixed(1);
        await restaurantServices.update({
          where: { _id: restaurantId },
          updateEntity: { rating: Number(avgRating), reviewsCount: allReviews.length }
        });
      }

      res.statusCode = constants.CREATED_STATUS_CODE;
      return res.json(review);
    } catch (error) {
      console.error('error on reviewController.addReview:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Get reviews for a restaurant
  getReviews: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const reviews = await reviewServices.findAll({
        where: { restaurant: req.params.restaurantId },
        populate: { path: 'user', select: 'name avatar loyalty' },
        sort: { createdAt: -1 }
      });

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json(reviews);
    } catch (error) {
      console.error('error on reviewController.getReviews:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  },

  // Delete review (Admin)
  deleteReview: async (req, res) => {
    const myLang = res.locals.language;
    const constants = await languageUtility(myLang);
    let response = {};

    try {
      const deleted = await reviewServices.delete({
        where: { _id: req.params.id || req.params.reviewId }
      });

      if (!deleted) {
        response.error = constants.NOT_FOUND_TYPE_ERROR;
        response.errorMessage = constants.REVIEW_NOT_FOUND;
        res.statusCode = constants.NOT_FOUND_STATUS_CODE;
        return res.json(response);
      }

      res.statusCode = constants.SUCCESS_STATUS_CODE;
      return res.json({ message: constants.REVIEW_DELETED });
    } catch (error) {
      console.error('error on reviewController.deleteReview:', error);
      response.error = constants.SOMETHING_WENT_WRONG_TYPE;
      response.errorMessage = constants.SOMETHING_WENT_WRONG;
      res.statusCode = constants.SOMETHING_WENT_WRONG_STATUS_CODE;
      return res.json(response);
    }
  }
};

export const {
  addReview,
  getReviews,
  deleteReview
} = reviewController;

export default reviewController;
