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

function getPollinationsImage(keyword, seed, width = 400, height = 300) {
  let cleanKw = (keyword || 'food').replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
  const prompt = `delicious ${cleanKw} food photography professional studio lighting`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&seed=${seed}`;
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Fixing MongoDB Foods to use Pollinations AI again...");
    const foods = await Food.find({}).populate('category');
    let foodCount = 0;
    for (let i = 0; i < foods.length; i++) {
      const food = foods[i];
      if (food.image.includes('loremflickr')) {
        food.image = getPollinationsImage(food.name, i + 1000);
        await food.save();
        foodCount++;
      }
    }
    console.log(`Updated ${foodCount} foods with Pollinations Images.`);

    console.log("Fixing MongoDB Restaurant Banners to use Pollinations AI...");
    const restaurants = await Restaurant.find({});
    let resCount = 0;
    for (let i = 0; i < restaurants.length; i++) {
      const res = restaurants[i];
      if (res.bannerImage.includes('loremflickr')) {
        const cuisine = res.cuisineTypes[0] || 'food';
        res.bannerImage = getPollinationsImage(`${cuisine} spread`, i + 5000, 800, 400);
        await res.save();
        resCount++;
      }
    }
    console.log(`Updated ${resCount} restaurant banners with Pollinations Images.`);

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
      const bannerImage = getPollinationsImage(`${cuisine} spread`, count + 5000, 800, 400);
      jsCode += `  { id: '${res._id}', name: \`${res.name.replace(/`/g, "'")}\`, rating: ${res.rating}, costForTwo: ${res.costForTwo}, cuisineTypes: ${JSON.stringify(res.cuisineTypes)}, deliveryTime: ${res.deliveryTime}, image: '${bannerImage}', offer: '${offer}', isVeg: ${isVeg} },\n`;
    }
    jsCode += "];";

    homeCode = homeCode.replace(/export const RESTAURANTS = \[[\s\S]*?\];/m, jsCode);
    fs.writeFileSync(homePath, homeCode);
    console.log("Updated Home.jsx banners with Pollinations.");

    // Update RestaurantDetails.jsx
    const detailsPath = path.join(__dirname, '../frontend/src/pages/user/RestaurantDetails.jsx');
    let detailsCode = fs.readFileSync(detailsPath, 'utf8');
    
    const replacementStr = `const getUniqueDishImage = (dishName, idx) => {
  let cleanKw = (dishName || 'food').replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
  const prompt = \`delicious \${cleanKw} food photography professional studio lighting\`;
  return \`https://image.pollinations.ai/prompt/\${encodeURIComponent(prompt)}?width=400&height=300&nologo=true&seed=\${idx + 2000}\`;
};`;
    
    const regex = /const getUniqueDishImage = \([\s\S]*?};/m;
    detailsCode = detailsCode.replace(regex, replacementStr);
    
    fs.writeFileSync(detailsPath, detailsCode);
    console.log("Updated RestaurantDetails.jsx to use Pollinations.");

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

run();
