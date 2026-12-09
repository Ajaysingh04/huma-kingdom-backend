export const couponValidator = {
  validateCoupon: async (data) => {
    const { code, subtotal } = data;
    if (!code || code.trim() === '') {
      return { error: true, errorMessage: 'Coupon code is required' };
    }
    if (subtotal === undefined || isNaN(Number(subtotal)) || Number(subtotal) < 0) {
      return { error: true, errorMessage: 'Valid order subtotal is required' };
    }
    return { error: false };
  },

  createCoupon: async (data) => {
    const { code, discountPercent, validTo } = data;
    if (!code || code.trim() === '') {
      return { error: true, errorMessage: 'Coupon code is required' };
    }
    if (discountPercent === undefined || isNaN(Number(discountPercent)) || Number(discountPercent) <= 0 || Number(discountPercent) > 100) {
      return { error: true, errorMessage: 'Discount percent must be between 1 and 100' };
    }
    if (!validTo) {
      return { error: true, errorMessage: 'Coupon expiry date (validTo) is required' };
    }
    return { error: false };
  }
};

export default couponValidator;
