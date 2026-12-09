export const restaurantValidator = {
  createRestaurant: async (data) => {
    const { name, deliveryTime, costForTwo } = data;
    if (!name || name.trim() === '') {
      return { error: true, errorMessage: 'Restaurant name is required' };
    }
    if (deliveryTime === undefined || isNaN(Number(deliveryTime))) {
      return { error: true, errorMessage: 'Valid delivery time (in minutes) is required' };
    }
    if (costForTwo === undefined || isNaN(Number(costForTwo))) {
      return { error: true, errorMessage: 'Valid cost for two is required' };
    }
    return { error: false };
  },

  updateRestaurant: async (data) => {
    return { error: false };
  }
};

export default restaurantValidator;
