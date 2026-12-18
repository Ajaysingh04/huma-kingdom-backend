import 'dotenv/config';
import mongoose from 'mongoose';
import Food from '../models/Food.js';
import Restaurant from '../models/Restaurant.js';
import Category from '../models/Category.js';

const targetId = process.env.SINGLE_VENDOR_RESTAURANT_ID;
const apply = process.argv.includes('--apply');

if (!process.env.MONGO_URI && !process.env.DB_URL) {
  throw new Error('Set MONGO_URI (or DB_URL) before running this migration.');
}
if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
  throw new Error('Set SINGLE_VENDOR_RESTAURANT_ID to the existing vendor restaurant ObjectId.');
}

try {
  await mongoose.connect(process.env.MONGO_URI || process.env.DB_URL, {
    serverSelectionTimeoutMS: 10000
  });

  const restaurant = await Restaurant.findById(targetId).select('_id name owner isActive').lean();
  if (!restaurant) throw new Error(`Target restaurant ${targetId} does not exist.`);
  if (restaurant.isActive === false) throw new Error(`Target restaurant "${restaurant.name}" is inactive.`);

  const beforeByRestaurant = await Food.aggregate([
    { $group: { _id: '$restaurant', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);
  const total = beforeByRestaurant.reduce((sum, row) => sum + row.count, 0);
  const alreadyAssigned = beforeByRestaurant.find((row) => String(row._id) === targetId)?.count || 0;
  const toMove = total - alreadyAssigned;

  console.log(`Target vendor: ${restaurant.name} (${targetId})`);
  console.log(`Catalog items: ${total}; already assigned: ${alreadyAssigned}; to move: ${toMove}`);
  console.log('Items by current restaurant:', JSON.stringify(beforeByRestaurant));

  if (!apply) {
    console.log('Dry run only. Re-run with --apply to reassign every Food item to this vendor.');
  } else {
    const foodsToMove = await Food.find({ restaurant: { $ne: new mongoose.Types.ObjectId(targetId) } })
      .select('_id restaurant')
      .lean();
    const backupCollection = mongoose.connection.collection('single_vendor_catalog_migration_backups');
    const backupId = `single-vendor-catalog:${targetId}`;
    await backupCollection.updateOne(
      { _id: backupId },
      {
        $setOnInsert: {
          targetRestaurant: new mongoose.Types.ObjectId(targetId),
          createdAt: new Date(),
          assignments: foodsToMove.map(({ _id, restaurant }) => ({ food: _id, previousRestaurant: restaurant }))
        }
      },
      { upsert: true }
    );

    const result = await Food.updateMany(
      { restaurant: { $ne: new mongoose.Types.ObjectId(targetId) } },
      { $set: { restaurant: new mongoose.Types.ObjectId(targetId) } }
    );
    const categoryIds = await Food.distinct('category', { restaurant: targetId });
    const categories = await Category.find({ _id: { $in: categoryIds } }).select('name').lean();
    const cuisineTypes = [...new Set(categories.map(({ name }) => String(name || '').trim()).filter(Boolean))];
    await Restaurant.updateOne({ _id: targetId }, { $set: { cuisineTypes } });

    console.log(`Reassigned ${result.modifiedCount} items. Vendor categories: ${cuisineTypes.join(', ') || '(none)'}`);
  }
} finally {
  await mongoose.disconnect();
}
