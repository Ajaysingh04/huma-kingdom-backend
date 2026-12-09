export const reviewValidator = {
  addReview: async (data) => {
    const { restaurantId, rating } = data;
    if (!restaurantId) {
      return { error: true, errorMessage: 'Restaurant ID is required' };
    }
    if (rating === undefined || isNaN(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
      return { error: true, errorMessage: 'Rating must be a number between 1 and 5' };
    }
    return { error: false };
  },

  addComment: async (data) => {
    const { text, reviewId } = data;
    if (!reviewId) {
      return { error: true, errorMessage: 'Review ID is required' };
    }
    if (!text || text.trim() === '') {
      return { error: true, errorMessage: 'Comment text cannot be empty' };
    }
    return { error: false };
  }
};

export default reviewValidator;
