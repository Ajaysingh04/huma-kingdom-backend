export const foodValidator = {
  createFood: async (data) => {
    const { name, price } = data;
    if (!name || name.trim() === '') {
      return { error: true, errorMessage: 'Dish name is required' };
    }
    if (price === undefined || isNaN(Number(price)) || Number(price) <= 0) {
      return { error: true, errorMessage: 'Valid food price is required' };
    }
    return { error: false };
  },

  createCategory: async (data) => {
    const { name } = data;
    if (!name || name.trim() === '') {
      return { error: true, errorMessage: 'Category name is required' };
    }
    return { error: false };
  }
};

export default foodValidator;
