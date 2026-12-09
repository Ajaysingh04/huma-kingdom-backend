import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/bitedash').then(async () => {
  const db = mongoose.connection.db;
  
  const coupons = await db.collection('coupons').find({}).toArray();
  const restaurant = await db.collection('restaurants').findOne({});
  
  console.log('Single Restaurant ID:', restaurant?._id);
  console.log('--- Coupons ---');
  coupons.forEach(c => {
    console.log(`Code: ${c.code}, Active: ${c.isActive}, MinOrder: ${c.minOrderValue}, Restaurant: ${c.restaurant}`);
  });
  
  process.exit(0);
});
