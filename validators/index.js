import authValidator from './authValidator.js';
import restaurantValidator from './restaurantValidator.js';
import foodValidator from './foodValidator.js';
import orderValidator from './orderValidator.js';
import couponValidator from './couponValidator.js';
import reviewValidator from './reviewValidator.js';
import withdrawalValidator from './withdrawalValidator.js';

export const validators = {
  ...authValidator,
  ...restaurantValidator,
  ...foodValidator,
  ...orderValidator,
  ...couponValidator,
  ...reviewValidator,
  ...withdrawalValidator,
  auth: authValidator,
  restaurant: restaurantValidator,
  food: foodValidator,
  order: orderValidator,
  coupon: couponValidator,
  review: reviewValidator,
  withdrawal: withdrawalValidator
};

export default validators;
