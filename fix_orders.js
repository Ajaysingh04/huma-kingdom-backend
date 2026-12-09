import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/bitedash').then(async () => {
  const db = mongoose.connection.db;
  
  const restaurant = await db.collection('restaurants').findOne({});
  if (!restaurant) {
    console.log('No restaurants exist');
    process.exit(0);
  }

  // Update ALL orders to point to this single restaurant
  const result = await db.collection('orders').updateMany(
    {}, 
    { $set: { restaurant: restaurant._id } }
  );

  console.log(`Updated ${result.modifiedCount} orders to point to the correct restaurant.`);
  process.exit(0);
});
