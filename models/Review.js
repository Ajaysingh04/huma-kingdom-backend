import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String },
    text: { type: String },
    createdAt: { type: Date, default: Date.now }
  }],
  foodPhoto: { type: String, default: '' }
}, { timestamps: true });

// Prevent duplicate reviews from the same user on the same restaurant
reviewSchema.index({ user: 1, restaurant: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);
export default Review;
