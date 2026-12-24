import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';
import Restaurant from '../models/Restaurant.js';
import Food from '../models/Food.js';
import User from '../models/User.js';
import Order from '../models/Order.js';

try { dns.setServers(['8.8.8.8', '1.1.1.1']); } catch (e) {}
dotenv.config();

const uri = process.env.TARGET_MONGO_URI || process.env.MONGO_URI;
if (!uri) {
  console.error('ERROR: Set TARGET_MONGO_URI or MONGO_URI.');
  process.exit(1);
}

const SHOWCASE_RESTAURANTS = [
  {
    name: 'Imran Royal Dry Fruits',
    description: 'Premium Kashmiri Almonds, Cashews, Pistachios & Royal Gift Hampers.',
    bannerImage: 'https://images.unsplash.com/photo-1596591606975-97ee5cef3a1e?w=900&q=80',
    cuisineTypes: ['Dry Fruits', 'Organic', 'Royal Gifts'],
    rating: 4.9,
    deliveryTime: 22,
    costForTwo: 450,
    offer: '30% OFF',
    isVeg: true,
    featured: true,
    address: { street: '18 Sarafa Bazaar', city: 'Indore', state: 'MP', zipCode: '452002' },
    matchRegex: /almond|cashew|kaju|badam|pistachio|walnut|dates|dry|raisin|saffron|fig/i
  },
  {
    name: 'Zaika-e-Nizam Biryani',
    description: 'Slow-cooked Hyderabadi Dum Biryani, Kebabs & Royal Mughlai Platters.',
    bannerImage: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=900&q=80',
    cuisineTypes: ['Biryani', 'Mughlai', 'Kebabs'],
    rating: 4.8,
    deliveryTime: 28,
    costForTwo: 550,
    offer: '₹120 OFF',
    isVeg: false,
    featured: true,
    address: { street: '42 MG Road', city: 'Indore', state: 'MP', zipCode: '452001' },
    matchRegex: /biryani|pulao|tikka|kebab|tandoori|butter chicken|paneer/i
  },
  {
    name: 'Shahi Darbar Kitchen',
    description: 'Authentic North Indian Curries, Dal Makhani & Garlic Naan.',
    bannerImage: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&q=80',
    cuisineTypes: ['North Indian', 'Thali', 'Curries'],
    rating: 4.7,
    deliveryTime: 25,
    costForTwo: 420,
    offer: '25% OFF',
    isVeg: false,
    featured: true,
    address: { street: '11 Vijay Nagar', city: 'Indore', state: 'MP', zipCode: '452010' },
    matchRegex: /curry|masala|dal|naan|roti|thali|paneer|kofta/i
  },
  {
    name: 'Huma Royal Bakery & Cakes',
    description: 'Artisanal Belgian Chocolate Cakes, Croissants & Freshly Baked Breads.',
    bannerImage: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&q=80',
    cuisineTypes: ['Bakery & Cakes', 'Desserts'],
    rating: 4.8,
    deliveryTime: 20,
    costForTwo: 350,
    offer: '20% OFF',
    isVeg: true,
    featured: true,
    address: { street: '9 Palasia Square', city: 'Indore', state: 'MP', zipCode: '452001' },
    matchRegex: /cake|pastry|brownie|cookie|muffin|donut|tiramisu|dessert|gulab|rasmalai/i
  },
  {
    name: 'Kesar Badam Dairy & Shakes',
    description: 'Saffron Badam Milk, Cold Coffee, Thick Shakes & Fresh Juices.',
    bannerImage: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=900&q=80',
    cuisineTypes: ['Beverages & Shakes', 'Dairy'],
    rating: 4.6,
    deliveryTime: 18,
    costForTwo: 250,
    offer: 'BUY 1 GET 1',
    isVeg: true,
    featured: true,
    address: { street: '24 Chappan Dukan', city: 'Indore', state: 'MP', zipCode: '452001' },
    matchRegex: /shake|coffee|tea|lassi|juice|mojito|smoothie|cola|drink/i
  },
  {
    name: 'Crown Burger & Grill Co.',
    description: 'Loaded Truffle Burgers, Crispy Sandwiches & Cheesy Fries.',
    bannerImage: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&q=80',
    cuisineTypes: ['Burgers', 'Fast Food', 'Wraps'],
    rating: 4.7,
    deliveryTime: 22,
    costForTwo: 380,
    offer: '40% OFF',
    isVeg: false,
    featured: true,
    address: { street: '76 Bhawarkua', city: 'Indore', state: 'MP', zipCode: '452001' },
    matchRegex: /burger|sandwich|fries|wrap|roll|nugget|sub/i
  },
  {
    name: 'Napoli Gold Woodfire Pizza',
    description: 'Hand-stretched Thin Crust Pizzas, Pasta & Garlic Breads.',
    bannerImage: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&q=80',
    cuisineTypes: ['Pizza', 'Italian', 'Pasta'],
    rating: 4.8,
    deliveryTime: 26,
    costForTwo: 499,
    offer: '50% OFF',
    isVeg: true,
    featured: true,
    address: { street: '55 Treasure Island Rd', city: 'Indore', state: 'MP', zipCode: '452001' },
    matchRegex: /pizza|pasta|margherita|pepperoni|lasagna|garlic bread/i
  },
  {
    name: 'Huma Organic Fresh Mart',
    description: 'Farm-fresh Groceries, Cold-Pressed Oils, Honey & Everyday Essentials.',
    bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&q=80',
    cuisineTypes: ['Grocery', 'Organic', 'Essentials'],
    rating: 4.9,
    deliveryTime: 15,
    costForTwo: 300,
    offer: 'FREE DELIVERY',
    isVeg: true,
    featured: true,
    address: { street: '3 New Palasia', city: 'Indore', state: 'MP', zipCode: '452001' },
    matchRegex: /honey|oil|ghee|rice|atta|organic|spices|grocery|salt|sugar/i
  }
];

const run = async () => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  const humaVendor = await User.findOne({ email: 'huma@vendor.com' });
  if (!humaVendor) {
    throw new Error('huma@vendor.com user not found in target DB.');
  }

  const baseRest = await Restaurant.findById('6b1a83313a2b3155cc4e412d') || await Restaurant.findOne({});
  const baseFoods = await Food.find({ restaurant: baseRest._id }).lean();

  let restCount = 0;
  let clonedFoods = 0;

  for (const spec of SHOWCASE_RESTAURANTS) {
    const { matchRegex, ...restData } = spec;
    const restDoc = await Restaurant.findOneAndUpdate(
      { name: spec.name },
      {
        $set: {
          ...restData,
          image: spec.bannerImage,
          owner: humaVendor._id,
          isActive: true,
          isOpenNow: true
        }
      },
      { upsert: true, new: true }
    );
    restCount += 1;

    const existingForRest = await Food.countDocuments({ restaurant: restDoc._id });
    if (existingForRest === 0 && baseFoods.length > 0) {
      let matched = baseFoods.filter((f) => matchRegex.test(`${f.name} ${f.description || ''}`));
      if (matched.length < 6) {
        matched = [...matched, ...baseFoods.slice(0, 10 - matched.length)];
      }
      const toInsert = matched.slice(0, 12).map((f) => {
        const { _id, createdAt, updatedAt, __v, ...restFields } = f;
        return { ...restFields, restaurant: restDoc._id };
      });
      if (toInsert.length > 0) {
        await Food.insertMany(toInsert);
        clonedFoods += toInsert.length;
      }
    }
  }

  // Clean up any leftover non-delivered test orders from earlier automated API checks
  const cleaned = await Order.deleteMany({ _id: '6b2cb8987cc845d780879d06' });

  console.log(JSON.stringify({
    showcaseRestaurantsUpserted: restCount,
    totalRestaurantsInDB: await Restaurant.countDocuments(),
    clonedFoodsAdded: clonedFoods,
    totalFoodsInDB: await Food.countDocuments(),
    cleanedTestOrders: cleaned.deletedCount
  }));
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
