import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import dns from 'dns';

try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch (e) {}
import User from '../models/User.js';
import Restaurant from '../models/Restaurant.js';

dotenv.config();

const targetUri = process.env.TARGET_MONGO_URI || process.env.MONGO_URI;
const defaultPassword = process.env.BOOTSTRAP_DEFAULT_PASSWORD || 'Huma@123';
const restaurantId = process.env.SINGLE_VENDOR_RESTAURANT_ID;

if (!targetUri) {
  console.error('ERROR: Set TARGET_MONGO_URI (or MONGO_URI) in environment.');
  process.exit(1);
}

const run = async () => {
  await mongoose.connect(targetUri, { serverSelectionTimeoutMS: 10000 });
  const hash = await bcrypt.hash(defaultPassword, 10);

  const accounts = [
    { name: 'Huma Kingdom Admin', email: 'admin@humakingdom.com', phone: '9999999999', role: 'admin' },
    { name: 'Huma Vendor Store', email: 'huma@vendor.com', phone: '9876543211', role: 'partner' },
    { name: 'Prince Rathore', email: 'huma@delivery.com', phone: '7589451349', role: 'delivery' },
    { name: 'Huma Kingdom', email: 'huma@custumer.com', phone: '7389451349', role: 'user' }
  ];

  const created = {};
  for (const acc of accounts) {
    const kyc = acc.role === 'partner' || acc.role === 'delivery'
      ? { status: 'approved', reviewedAt: new Date() }
      : undefined;
    const doc = await User.findOneAndUpdate(
      { email: acc.email },
      {
        $setOnInsert: {
          name: acc.name,
          email: acc.email,
          phone: acc.phone,
          password: hash,
          role: acc.role,
          isVerified: true,
          isActive: true,
          ...(kyc ? { kyc } : {})
        }
      },
      { upsert: true, new: true }
    );
    created[acc.role] = doc._id;
  }

  if (restaurantId && mongoose.Types.ObjectId.isValid(restaurantId) && created.partner) {
    await Restaurant.updateOne(
      { _id: new mongoose.Types.ObjectId(restaurantId) },
      { $set: { owner: created.partner } }
    );
  }

  console.log('Huma Kingdom starter accounts ready (existing accounts untouched).');
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Bootstrap failed:', err.message);
  process.exit(1);
});
