import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  icon: { type: String, default: '🍕' }, // Emoji or icon identifier
  image: { type: String, default: '' }, // High-res category image URL
  filterTag: { type: String, default: '' }, // Tag matching cuisine filters (e.g. 'Pizza', 'Burgers')
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

const Category = mongoose.model('Category', categorySchema);
export default Category;
