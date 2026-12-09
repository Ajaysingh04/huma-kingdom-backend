import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  description: { type: String, default: '' },
  bannerImage: { type: String, required: true },
  image: { type: String }, // Direct alias for frontend image access
  photos: [{ type: String }], // Gallery / ambience photos
  cuisineTypes: [{ type: String }],
  rating: { type: Number, default: 4.5 },
  reviewsCount: { type: Number, default: 0 },
  deliveryTime: { type: Number, required: true, default: 30 }, // average in mins
  distance: { type: Number, default: 2.5 }, // in km
  costForTwo: { type: Number, required: true, default: 400 },
  offer: { type: String, default: '' }, // e.g. '50% OFF', '₹100 OFF'
  isVeg: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  featured: { type: Boolean, default: false },
  isPromoted: { type: Boolean, default: false },
  isDining: { type: Boolean, default: false },
  isGold: { type: Boolean, default: false },
  hasOutdoorSeating: { type: Boolean, default: false },
  servesAlcohol: { type: Boolean, default: false },
  isOpenNow: { type: Boolean, default: true },
  location: { type: String, default: '' },
  pushToken: { type: String, default: null },
  fcmToken: { type: String, default: null },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  staff: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['Manager', 'Kitchen Staff'], default: 'Kitchen Staff' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    addedOn: { type: Date, default: Date.now }
  }],
  staffInvites: [{
    email: { type: String, required: true },
    role: { type: String, required: true },
    token: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    invitedOn: { type: Date, default: Date.now }
  }],
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: 'Indore' },
    state: { type: String, default: 'MP' },
    zipCode: { type: String, default: '452001' },
    coordinates: {
      lat: { type: Number, default: 22.7196 },
      lng: { type: Number, default: 75.8577 }
    }
  },
  bankDetails: {
    bankName: { type: String, default: '' },
    accountHolderName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    ifscCode: { type: String, default: '' }
  },
  gstDetails: {
    gstNumber: { type: String, default: '' },
    panNumber: { type: String, default: '' }
  },
  openingHours: {
    open: { type: String, default: '10:00 AM' },
    close: { type: String, default: '11:00 PM' }
  }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (doc, ret) => {
      if (ret.address && typeof ret.address === 'object') {
        ret.addressDetails = { ...ret.address };
        ret.address = [ret.address.street, ret.address.city, ret.address.state].filter(Boolean).join(', ') || 'Indore, MP';
      }
      return ret;
    }
  },
  toObject: {
    virtuals: true,
    transform: (doc, ret) => {
      if (ret.address && typeof ret.address === 'object') {
        ret.addressDetails = { ...ret.address };
        ret.address = [ret.address.street, ret.address.city, ret.address.state].filter(Boolean).join(', ') || 'Indore, MP';
      }
      return ret;
    }
  }
});

// Pre-save hook to ensure image and bannerImage are always in sync
restaurantSchema.pre('save', function (next) {
  if (!this.image && this.bannerImage) {
    this.image = this.bannerImage;
  }
  if (!this.bannerImage && this.image) {
    this.bannerImage = this.image;
  }
  next();
});

const Restaurant = mongoose.model('Restaurant', restaurantSchema);
export default Restaurant;
