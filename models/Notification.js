import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['order', 'offer', 'system', 'payout', 'review', 'menu'], 
    default: 'order' 
  },
  data: { type: Object, default: {} },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
