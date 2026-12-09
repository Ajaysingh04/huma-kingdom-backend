import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/bitedash').then(async () => {
  const db = mongoose.connection.db;
  
  const user = await db.collection('users').findOne({ email: 'appsica086@gmail.com' });
  if (!user) {
    console.log('User not found');
    process.exit(0);
  }

  // Get one restaurant to keep
  const restaurantToKeep = await db.collection('restaurants').findOne({});
  if (!restaurantToKeep) {
    console.log('No restaurants exist');
    process.exit(0);
  }

  // Ensure user owns it
  await db.collection('restaurants').updateOne(
    { _id: restaurantToKeep._id },
    { $set: { owner: user._id, name: "My Partner Restaurant" } }
  );

  // Delete all others
  const result = await db.collection('restaurants').deleteMany({
    _id: { $ne: restaurantToKeep._id }
  });

  console.log(`Kept 1 restaurant. Deleted ${result.deletedCount} other restaurants.`);
  process.exit(0);
});
