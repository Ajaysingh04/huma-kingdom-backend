import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/bitedash').then(async () => {
  const db = mongoose.connection.db;
  
  const user = await db.collection('users').findOne({ email: 'appsica086@gmail.com' });
  console.log('Partner User ID:', user?._id);

  const restaurant = await db.collection('restaurants').findOne({});
  console.log('Restaurant Owner ID:', restaurant?.owner);
  
  const orders = await db.collection('orders').find({}).toArray();
  console.log('Total Orders:', orders.length);
  if (orders.length > 0) {
    console.log('Latest Order Restaurant ID:', orders[orders.length-1].restaurant);
    console.log('Is Latest Order Rest ID == Restaurant ID?', orders[orders.length-1].restaurant?.toString() === restaurant?._id?.toString());
  }

  process.exit(0);
});
