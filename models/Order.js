import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  items: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true }
  }],
  deliveryAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true }
  },
  billDetails: {
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 40 },
    tax: { type: Number, required: true },
    codCharge: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true }
  },
  couponApplied: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
  paymentDetails: {
    method: { type: String, enum: ['cod', 'card', 'upi'], required: true },
    gateway: { type: String, enum: ['stripe', 'razorpay', 'none'], default: 'none' },
    paymentId: { type: String },
    status: { type: String, enum: ['pending', 'paid', 'completed', 'failed', 'refund_requested', 'refunded'], default: 'pending' }
  },
  status: {
    type: String,
    enum: ['placed', 'accepted', 'confirmed', 'preparing', 'packed', 'ready', 'ready_for_pickup', 'picked_up', 'out-for-delivery', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed',
    index: true
  },
  handoverOtp: {
    type: String,
    default: () => String(Math.floor(1000 + Math.random() * 9000))
  },
  paymentCollectedMethod: { type: String },
  deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // role must be 'delivery'
  deliveryCoordinates: {
    lat: { type: Number },
    lng: { type: Number }
  },
  deliveredAt: { type: Date }
}, { timestamps: true });

const Order = mongoose.model('Order', orderSchema);
export default Order;
