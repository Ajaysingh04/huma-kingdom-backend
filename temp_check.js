import mongoose from 'mongoose';
mongoose.connect('mongodb://localhost:27017/food-delivery').then(async () => {
  const db = mongoose.connection.db;
  const restaurants = await db.collection('restaurants').find({ owner: { $exists: true, $ne: null } }).toArray();
  if (restaurants.length === 0) {
    console.log('NO_OWNER_RESTAURANTS');
  } else {
    for (const r of restaurants) {
      console.log('Restaurant:', r.name);
      const foods = await db.collection('foods').find({ restaurant: r._id }).toArray();
      console.log('Items:', foods.map(f => f.name).join(', '));
    }
  }
  process.exit(0);
});
