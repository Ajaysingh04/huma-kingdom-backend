import Razorpay from 'razorpay';
import crypto from 'crypto';

let razorpayInstance = null;

export const getRazorpayInstance = () => {
  if (razorpayInstance) return razorpayInstance;
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (keyId && keySecret && !keyId.includes('mock')) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });
  }
  return razorpayInstance;
};

export const createRazorpayOrder = async (amountInRupees, receipt) => {
  const rzp = getRazorpayInstance();
  const amountInPaise = Math.round(amountInRupees * 100);

  if (rzp) {
    const order = await rzp.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receipt || `rec_${Date.now()}`
    });
    return {
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID?.trim()
    };
  }

  // Fallback mock order
  return {
    mockOrderId: `mock_rzp_${Date.now()}`,
    amount: amountInPaise,
    currency: 'INR',
    key: 'rzp_test_mock_key'
  };
};

export const verifyRazorpaySignature = (orderId, paymentId, signature) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const isProd = process.env.NODE_ENV === 'production';
  if (!keySecret || !signature) {
    // Only allow mock payments in non-production. Production always requires a
    // valid HMAC signature.
    if (!isProd && paymentId) return true;
    return false;
  }

  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generatedSignature === signature;
};

export default {
  getRazorpayInstance,
  createRazorpayOrder,
  verifyRazorpaySignature
};
