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

export const createRazorpayOrder = async (amountInRupees, receipt, notes = {}) => {
  const rzp = getRazorpayInstance();
  const amountInPaise = Math.round(amountInRupees * 100);

  if (rzp) {
    const order = await rzp.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receipt || `rec_${Date.now()}`,
      notes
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

export const createCartFingerprint = (items = []) => {
  const normalized = items.map((item) => `${item.foodId || item.food || item._id || item.id}:${Number(item.quantity) || 1}`).sort();
  return crypto.createHash('sha256').update(normalized.join('|')).digest('hex');
};

export const verifyRazorpayPayment = async (details, expectedAmountInRupees, expectedOrderData = {}) => {
  const orderId = details?.razorpay_order_id;
  const paymentId = details?.razorpay_payment_id;
  const signature = details?.razorpay_signature;
  if (!orderId || !paymentId || !verifyRazorpaySignature(orderId, paymentId, signature)) return false;

  const rzp = getRazorpayInstance();
  if (!rzp) return false;
  const [payment, order] = await Promise.all([rzp.payments.fetch(paymentId), rzp.orders.fetch(orderId)]);
  const paymentOk = ['captured', 'authorized'].includes(payment?.status);
  const orderOk = ['paid', 'attempted'].includes(order?.status);
  return payment?.order_id === orderId &&
    paymentOk &&
    String(payment?.currency || '').toUpperCase() === 'INR' &&
    Number(payment?.amount) === Math.round(Number(expectedAmountInRupees) * 100) &&
    Number(order?.amount) === Math.round(Number(expectedAmountInRupees) * 100) &&
    orderOk &&
    order?.notes?.userId === String(expectedOrderData.userId) &&
    order?.notes?.restaurantId === String(expectedOrderData.restaurantId) &&
    order?.notes?.cartFingerprint === expectedOrderData.cartFingerprint;
};

export default {
  getRazorpayInstance,
  createRazorpayOrder,
  createCartFingerprint,
  verifyRazorpaySignature,
  verifyRazorpayPayment
};
