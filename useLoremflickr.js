import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import Restaurant from './models/Restaurant.js';
import Food from './models/Food.js';
import Category from './models/Category.js';

function getLoremFlickrImage(keyword, seed, width = 400, height = 300) {
  // Clean the keyword to be just a simple word like 'pizza', 'burger', 'food'
  let cleanKw = (keyword || 'food').toLowerCase().replace(/[^a-z0-9]/g, ' ').trim().split(' ')[0];
  if (!cleanKw) cleanKw = 'food';
  return `https://loremflickr.com/${width}/${height}/${cleanKw},food?lock=${seed}`;
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Fixing MongoDB Foods...");
    const foods = await Food.find({}).populate('category');
    let foodCount = 0;
    for (let i = 0; i < foods.length; i++) {
      const food = foods[i];
      if (!food.image || food.image.includes('mealdb') || food.image.includes('unsplash') || food.image.includes('dish_default') || food.image.includes('pollinations') || food.image.includes('loremflickr')) {
        const catName = food.category ? food.category.name : food.name;
        food.image = getLoremFlickrImage(food.name, i + 100);
        await food.save();
        foodCount++;
      }
    }
    console.log(`Updated ${foodCount} foods with LoremFlickr Images.`);

    console.log("Fixing MongoDB Restaurant Banners...");
    const restaurants = await Restaurant.find({});
    let resCount = 0;
    for (let i = 0; i < restaurants.length; i++) {
      const res = restaurants[i];
      if (!res.bannerImage || res.bannerImage.includes('mealdb') || res.bannerImage.includes('unsplash') || res.bannerImage.includes('dish_default') || res.bannerImage.includes('pollinations') || res.bannerImage.includes('loremflickr')) {
        const cuisine = res.cuisineTypes[0] || 'food';
        res.bannerImage = getLoremFlickrImage(cuisine, i + 500, 800, 400);
        await res.save();
        resCount++;
      }
    }
    console.log(`Updated ${resCount} restaurant banners with LoremFlickr Images.`);

    // Update Home.jsx
    const homePath = path.join(__dirname, '../frontend/src/pages/user/Home.jsx');
    let homeCode = fs.readFileSync(homePath, 'utf8');
    
    let jsCode = "export const RESTAURANTS = [\n";
    let count = 0;
    for (const res of restaurants) {
      count++;
      const isVeg = res.cuisineTypes.includes('Desserts') || res.cuisineTypes.includes('Mithai') || res.cuisineTypes.includes('Bakery') || res.cuisineTypes.includes('Ice Cream') || res.cuisineTypes.includes('Healthy');
      let offer = "";
      if (Math.random() > 0.5) offer = "50% OFF";
      else if (Math.random() > 0.5) offer = "₹100 OFF";
      
      const cuisine = res.cuisineTypes[0] || 'food';
      const bannerImage = getLoremFlickrImage(cuisine, count + 500, 800, 400);
      jsCode += `  { id: '${res._id}', name: \`${res.name.replace(/`/g, "'")}\`, rating: ${res.rating}, costForTwo: ${res.costForTwo}, cuisineTypes: ${JSON.stringify(res.cuisineTypes)}, deliveryTime: ${res.deliveryTime}, image: '${bannerImage}', offer: '${offer}', isVeg: ${isVeg} },\n`;
    }
    jsCode += "];";

    homeCode = homeCode.replace(/export const RESTAURANTS = \[[\s\S]*?\];/m, jsCode);
    
    // Add loading="lazy" to the images in Home.jsx
    homeCode = homeCode.replace(/<img src=\{res\.image\} alt=\{res\.name\} className="(.*?)" \/>/g, '<img src={res.image} alt={res.name} loading="lazy" className="$1" />');
    
    fs.writeFileSync(homePath, homeCode);
    console.log("Updated Home.jsx banners and added lazy loading.");

    // Update RestaurantDetails.jsx
    const detailsPath = path.join(__dirname, '../frontend/src/pages/user/RestaurantDetails.jsx');
    let detailsCode = fs.readFileSync(detailsPath, 'utf8');
    
    const replacementStr = `const getUniqueDishImage = (cuisine, idx) => {
  let cleanKw = (cuisine || 'food').toLowerCase().replace(/[^a-z0-9]/g, ' ').trim().split(' ')[0];
  if (!cleanKw) cleanKw = 'food';
  const seed = idx + 1000;
  return \`https://loremflickr.com/400/300/\${cleanKw},food?lock=\${seed}\`;
};`;
    
    const regex = /const getUniqueDishImage = \([\s\S]*?};/m;
    detailsCode = detailsCode.replace(regex, replacementStr);
    fs.writeFileSync(detailsPath, detailsCode);
    console.log("Updated RestaurantDetails.jsx.");

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

run();
