import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/bitedash').then(async () => {
  const db = mongoose.connection.db;
  
  // Find the single restaurant we kept
  const restaurant = await db.collection('restaurants').findOne({});
  if (!restaurant) {
    console.log('No restaurants exist');
    process.exit(0);
  }

  // Update ALL food items in the database to belong to this single restaurant
  const result = await db.collection('foods').updateMany(
    {}, 
    { $set: { restaurant: restaurant._id } }
  );

  console.log(`Updated ${result.modifiedCount} food items to belong to the restaurant: ${restaurant.name}`);
  process.exit(0);
});
