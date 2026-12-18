import mongoose from 'mongoose';

const foodSchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true },
  image: { type: String, required: true },
  isVeg: { type: Boolean, default: false },
  rating: { type: Number, default: 4.5 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  inStock: { type: Boolean, default: true },
  isBestseller: { type: Boolean, default: false },
  isCombo: { type: Boolean, default: false },
  badge: { type: String, default: '' }, // 'Bestseller', 'Must Try', 'Chef Special'
  dietGoal: [{ type: String }], // 'high-protein', 'keto', 'low-cal', 'vegan'
  mood: [{ type: String }], // 'comfort', 'party', 'quick-bite', 'late-night'
  calories: { type: Number, default: 0 },
  ingredients: [{ type: String }],
  arModelUrl: { type: String, default: '' }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

const Food = mongoose.model('Food', foodSchema);
export default Food;
