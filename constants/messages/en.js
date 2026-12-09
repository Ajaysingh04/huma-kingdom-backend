import CONSTANTS from '../constants.js';

export const enMessages = {
  ...CONSTANTS,

  // General
  SUCCESS: 'Operation completed successfully.',
  SOMETHING_WENT_WRONG: 'Something went wrong, please try again later.',
  NOT_FOUND: 'Resource not found.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  FORBIDDEN: 'Access forbidden.',
  INVALID_INPUT: 'Invalid input provided.',

  // Authentication & User
  USER_REGISTERED_SUCCESS: 'Registration successful! Verification OTP sent to your email.',
  USER_ALREADY_EXISTS: 'An account with this email already exists.',
  DUPLICATE_EMAIL_EXIST: 'Email address is already in use.',
  DUPLICATE_MOBILE_EXIST: 'Mobile number is already in use.',
  DUPLICATE_USERNAME_EXIST: 'Username is already taken.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  ACCOUNT_NOT_VERIFIED: 'Account not verified. Please verify your OTP code.',
  OTP_SENT_SUCCESS: 'Verification OTP has been sent to your email.',
  OTP_INVALID_OR_EXPIRED: 'Invalid or expired verification code.',
  ACCOUNT_VERIFIED_SUCCESS: 'Account verified successfully!',
  LOGIN_SUCCESS: 'Login successful!',
  LOGOUT_SUCCESS: 'Logged out successfully.',
  TOKEN_REFRESH_SUCCESS: 'Token refreshed successfully.',
  NO_REFRESH_TOKEN: 'No refresh token provided.',
  INVALID_REFRESH_TOKEN: 'Refresh token is invalid or expired.',
  PASSWORD_RESET_OTP_SENT: 'Password reset code has been sent to your email.',
  PASSWORD_RESET_SUCCESS: 'Password has been reset successfully. Please log in.',
  NO_ACCOUNT_WITH_EMAIL: 'No account associated with this email address.',
  CLERK_SYNC_SUCCESS: 'Clerk account synchronized successfully!',
  PROFILE_FETCH_SUCCESS: 'User profile fetched successfully.',
  PROFILE_UPDATE_SUCCESS: 'Profile updated successfully.',
  AVATAR_UPDATE_SUCCESS: 'Profile picture updated successfully.',
  NO_IMAGE_UPLOADED: 'No image uploaded.',
  KYC_SUBMIT_SUCCESS: 'KYC documents submitted successfully.',
  KYC_UPDATE_SUCCESS: 'KYC status updated successfully.',
  INVALID_KYC_STATUS: 'Invalid KYC status provided.',
  ONLY_DELIVERY_KYC: 'Only delivery partners can submit KYC documents.',

  // Restaurants & Foods
  RESTAURANT_CREATED: 'Restaurant created successfully.',
  RESTAURANT_UPDATED: 'Restaurant updated successfully.',
  RESTAURANT_DEACTIVATED: 'Restaurant deactivated successfully.',
  RESTAURANT_NOT_FOUND: 'Restaurant not found.',
  FOOD_CREATED: 'Food item created successfully.',
  FOOD_UPDATED: 'Food item updated successfully.',
  FOOD_DEACTIVATED: 'Food item marked out of stock.',
  FOOD_NOT_FOUND: 'Food item not found.',
  CATEGORY_CREATED: 'Category created successfully.',
  CATEGORY_NOT_FOUND: 'Category not found.',

  // Orders
  ORDER_CREATED: 'Order placed successfully.',
  NO_ITEMS_IN_ORDER: 'No items in order.',
  ORDER_NOT_FOUND: 'Order not found.',
  ORDER_CANCELLED: 'Order cancelled successfully.',
  CANNOT_CANCEL_ORDER: 'Cannot cancel order in its current status.',
  REFUND_REQUESTED: 'Refund request submitted successfully.',
  ORDER_STATUS_UPDATED: 'Order status updated successfully.',
  PAYMENT_VERIFIED: 'Payment verified successfully.',
  PAYMENT_SIGNATURE_INVALID: 'Invalid payment signature sent.',
  COORDINATES_UPDATED: 'Delivery coordinates updated successfully.',

  // Coupons
  COUPON_APPLIED: 'Coupon code applied successfully!',
  COUPON_INVALID: 'Coupon code is invalid.',
  COUPON_EXPIRED: 'Coupon has expired.',
  COUPON_MIN_ORDER: 'Minimum order value requirement not met for this coupon.',
  COUPON_EXISTS: 'Coupon code already exists.',
  COUPON_CREATED: 'Coupon created successfully.',
  COUPON_DEACTIVATED: 'Coupon deactivated successfully.',

  // Reviews
  REVIEW_ADDED: 'Review submitted successfully.',
  REVIEW_EXISTS: 'You have already reviewed this restaurant.',
  REVIEW_NOT_FOUND: 'Review not found.',
  REVIEW_DELETED: 'Review deleted successfully.',

  // Withdrawals
  WITHDRAWAL_REQUESTED: 'Withdrawal request submitted successfully.',
  WITHDRAWAL_NOT_FOUND: 'Withdrawal request not found.',
  WITHDRAWAL_UPDATED: 'Withdrawal status updated successfully.',

  // Settings
  SETTINGS_UPDATED: 'Settings updated successfully.',
  IMAGE_UPLOAD_FAILED: 'Image upload failed.',

  // Group Order
  GROUP_CREATED: 'Group Cart created successfully.',
  GROUP_JOINED: 'Joined Group Cart successfully.',
  GROUP_NOT_FOUND: 'Active Group Cart not found for this code.',
  GROUP_LOCKED: 'Group Cart locked successfully.',

  // Partner
  STAFF_INVITE_SENT: 'Staff invite sent successfully.',
  STAFF_INVITE_EXISTS: 'Invite already sent to this email.',
  STAFF_INVITE_EXPIRED: 'This invite link has expired.',
  STAFF_JOINED: 'Successfully joined the restaurant team!',
  ALREADY_STAFF_MEMBER: 'You are already a staff member for this restaurant.'
};

export default enMessages;
