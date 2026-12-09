export const orderValidator = {
  createOrder: async (data) => {
    const { items, deliveryAddress, paymentMethod } = data || {};
    if (!items || !Array.isArray(items) || items.length === 0) {
      return { error: true, errorMessage: 'Order must contain at least one item' };
    }

    if (!deliveryAddress) {
      return { error: true, errorMessage: 'Valid delivery address is required' };
    }

    const hasAddress = typeof deliveryAddress === 'string'
      ? deliveryAddress.trim().length > 0
      : (deliveryAddress.street || deliveryAddress.addressLine1 || deliveryAddress.address || deliveryAddress.city);

    if (!hasAddress) {
      return { error: true, errorMessage: 'Valid delivery address details are required' };
    }

    const normMethod = String(paymentMethod || 'cod').toLowerCase();
    const validMethods = ['cod', 'card', 'upi', 'online', 'cash on delivery', 'cash_on_delivery', 'razorpay'];
    if (!validMethods.includes(normMethod)) {
      return { error: true, errorMessage: 'Valid payment method (cod, card, upi, online) is required' };
    }

    return { error: false };
  },

  razorpayIntent: async (data) => {
    const { items } = data || {};
    if (!items || !Array.isArray(items) || items.length === 0) {
      return { error: true, errorMessage: 'Cart items are required to calculate payment intent' };
    }
    return { error: false };
  }
};

export default orderValidator;
