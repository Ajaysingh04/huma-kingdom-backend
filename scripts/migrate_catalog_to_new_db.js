import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';

try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch (e) {}

dotenv.config();

const isApply = process.argv.includes('--apply');
const sourceUri = process.env.SOURCE_MONGO_URI || process.env.MONGO_URI;
const targetUri = process.env.TARGET_MONGO_URI;
const sourceRestaurantId = process.env.SOURCE_RESTAURANT_ID || '';
const targetRestaurantId = process.env.TARGET_RESTAURANT_ID || '';

if (!sourceUri || !targetUri) {
  console.error('ERROR: Set SOURCE_MONGO_URI and TARGET_MONGO_URI in environment variables.');
  process.exit(1);
}

if (sourceUri === targetUri) {
  console.error('ERROR: SOURCE_MONGO_URI and TARGET_MONGO_URI must be different databases.');
  process.exit(1);
}

const stripSensitiveRestaurantFields = (doc) => {
  const {
    _id,
    __v,
    owner,
    staff,
    staffInvites,
    pushToken,
    fcmToken,
    bankDetails,
    gstDetails,
    ...rest
  } = doc;
  return rest;
};

const run = async () => {
  console.log(`Mode: ${isApply ? 'APPLY (writes ONLY to target DB)' : 'DRY-RUN (read-only on both DBs)'}`);

  const sourceConn = await mongoose.createConnection(sourceUri, { serverSelectionTimeoutMS: 10000 }).asPromise();
  const targetConn = await mongoose.createConnection(targetUri, { serverSelectionTimeoutMS: 10000 }).asPromise();

  try {
    const srcDb = sourceConn.db;
    const tgtDb = targetConn.db;

    const categories = await srcDb.collection('categories').find({}).toArray();
    const restaurants = await srcDb.collection('restaurants').find({}).toArray();
    const humaRest =
      (sourceRestaurantId && restaurants.find((r) => String(r._id) === sourceRestaurantId)) ||
      restaurants.find((r) => /huma/i.test(r.name || '')) ||
      restaurants[0];

    if (!humaRest) {
      throw new Error('No restaurant found in source database.');
    }

    const foods = await srcDb
      .collection('foods')
      .find({ restaurant: humaRest._id })
      .toArray();
    const coupons = await srcDb.collection('coupons').find({}).toArray();
    const settings = await srcDb.collection('settings').find({}).toArray();

    console.log('--- Source Catalog Summary (Read-Only) ---');
    console.log(`Categories: ${categories.length}`);
    console.log(`Selected Huma Restaurant: "${humaRest.name}" (sourceId=${humaRest._id})`);
    console.log(`Foods linked to Huma Restaurant: ${foods.length}`);
    console.log(`Coupons: ${coupons.length}`);
    console.log(`Settings: ${settings.length}`);
    console.log('Excluded (NOT copied): users, orders, notifications, reviews, withdrawals, groupcarts');

    const newRestObjectId =
      targetRestaurantId && mongoose.Types.ObjectId.isValid(targetRestaurantId)
        ? new mongoose.Types.ObjectId(targetRestaurantId)
        : humaRest._id;

    if (!isApply) {
      console.log(`DRY-RUN complete. Target SINGLE_VENDOR_RESTAURANT_ID will be: ${newRestObjectId}`);
      console.log('No writes performed. Re-run with --apply when ready.');
      return;
    }

    // 1. Upsert Categories by name and build old -> new ID map
    const categoryMap = new Map();
    for (const cat of categories) {
      const { _id, __v, ...catData } = cat;
      const res = await tgtDb.collection('categories').findOneAndUpdate(
        { name: cat.name },
        { $set: catData, $setOnInsert: { _id } },
        { upsert: true, returnDocument: 'after' }
      );
      const tgtId = res?._id || _id;
      categoryMap.set(String(_id), tgtId);
    }

    // 2. Upsert Huma Restaurant (sanitized, no owner/staff/bank/tokens)
    const sanitizedRest = stripSensitiveRestaurantFields(humaRest);
    await tgtDb.collection('restaurants').updateOne(
      { _id: newRestObjectId },
      { $set: sanitizedRest },
      { upsert: true }
    );

    // 3. Upsert Foods linked to newRestObjectId and mapped Category ID
    let foodsUpserted = 0;
    for (const food of foods) {
      const { _id, __v, restaurant, category, ...foodData } = food;
      const mappedCategory = categoryMap.get(String(category)) || category;
      await tgtDb.collection('foods').updateOne(
        { _id },
        {
          $set: {
            ...foodData,
            restaurant: newRestObjectId,
            category: mappedCategory
          }
        },
        { upsert: true }
      );
      foodsUpserted += 1;
    }

    // 4. Upsert Coupons by code
    for (const coupon of coupons) {
      const { _id, __v, ...couponData } = coupon;
      await tgtDb.collection('coupons').updateOne(
        { code: coupon.code },
        { $set: couponData, $setOnInsert: { _id } },
        { upsert: true }
      );
    }

    // 5. Upsert Store Settings
    for (const s of settings) {
      const { _id, __v, ...settingsData } = s;
      await tgtDb.collection('settings').updateOne(
        { _id },
        { $set: settingsData },
        { upsert: true }
      );
    }

    console.log('--- Migration Applied Successfully ---');
    console.log(`Target SINGLE_VENDOR_RESTAURANT_ID: ${newRestObjectId}`);
    console.log(`Categories synced: ${categories.length}, Foods synced: ${foodsUpserted}, Coupons synced: ${coupons.length}`);
  } finally {
    await sourceConn.close();
    await targetConn.close();
  }
};

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});

