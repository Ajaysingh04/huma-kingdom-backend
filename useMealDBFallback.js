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

const mealdb = JSON.parse(fs.readFileSync(path.join(__dirname, 'mealdb_mapped.json'), 'utf8'));

function getMealDbImage(keyword, seed) {
  let cleanKw = (keyword || 'food').toLowerCase().replace(/[^a-z0-9]/g, ' ').trim().split(' ')[0];
  let cat = 'food';
  if (cleanKw.includes('pizza')) cat = 'pizza';
  else if (cleanKw.includes('burger') || cleanKw.includes('mac')) cat = 'burger';
  else if (cleanKw.includes('chicken')) cat = 'chicken';
  else if (cleanKw.includes('beef') || cleanKw.includes('steak')) cat = 'beef';
  else if (cleanKw.includes('fish') || cleanKw.includes('salmon') || cleanKw.includes('prawn')) cat = 'seafood';
  else if (cleanKw.includes('cake') || cleanKw.includes('tart') || cleanKw.includes('pie') || cleanKw.includes('pudding') || cleanKw.includes('dessert') || cleanKw.includes('sweet')) cat = 'dessert';
  else if (cleanKw.includes('pasta') || cleanKw.includes('spaghetti') || cleanKw.includes('penne')) cat = 'pasta';
  else if (cleanKw.includes('salad') || cleanKw.includes('healthy')) cat = 'salad';
  else if (cleanKw.includes('curry') || cleanKw.includes('masala') || cleanKw.includes('tikka') || cleanKw.includes('indian')) cat = 'indian';
  else if (cleanKw.includes('noodle')) cat = 'noodles';
  else if (cleanKw.includes('sandwich') || cleanKw.includes('wrap') || cleanKw.includes('roll')) cat = 'sandwich';
  else if (cleanKw.includes('pork') || cleanKw.includes('bacon')) cat = 'pork';
  else if (cleanKw.includes('beverage') || cleanKw.includes('shake') || cleanKw.includes('coffee') || cleanKw.includes('tea')) cat = 'food';
  else if (mealdb[cleanKw]) cat = cleanKw;
  
  if (!mealdb[cat] || mealdb[cat].length === 0) cat = 'food';
  
  const arr = mealdb[cat];
  return arr[seed % arr.length];
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Fixing MongoDB Foods...");
    const foods = await Food.find({}).populate('category');
    let foodCount = 0;
    for (let i = 0; i < foods.length; i++) {
      const food = foods[i];
      if (food.image.includes('pollinations') || food.image.includes('loremflickr')) {
        const catName = food.category ? food.category.name : food.name;
        food.image = getMealDbImage(food.name + ' ' + catName, i + 1000);
        await food.save();
        foodCount++;
      }
    }
    console.log(`Updated ${foodCount} foods with MealDB Images.`);

    console.log("Fixing MongoDB Restaurant Banners...");
    const restaurants = await Restaurant.find({});
    let resCount = 0;
    for (let i = 0; i < restaurants.length; i++) {
      const res = restaurants[i];
      if (res.bannerImage.includes('pollinations') || res.bannerImage.includes('loremflickr')) {
        const cuisine = res.cuisineTypes[0] || 'food';
        res.bannerImage = getMealDbImage(cuisine, i + 5000);
        await res.save();
        resCount++;
      }
    }
    console.log(`Updated ${resCount} restaurant banners with MealDB Images.`);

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
      const bannerImage = getMealDbImage(cuisine, count + 5000);
      jsCode += `  { id: '${res._id}', name: \`${res.name.replace(/`/g, "'")}\`, rating: ${res.rating}, costForTwo: ${res.costForTwo}, cuisineTypes: ${JSON.stringify(res.cuisineTypes)}, deliveryTime: ${res.deliveryTime}, image: '${bannerImage}', offer: '${offer}', isVeg: ${isVeg} },\n`;
    }
    jsCode += "];";

    homeCode = homeCode.replace(/export const RESTAURANTS = \[[\s\S]*?\];/m, jsCode);
    fs.writeFileSync(homePath, homeCode);
    console.log("Updated Home.jsx banners with MealDB.");

    // Update RestaurantDetails.jsx
    const detailsPath = path.join(__dirname, '../frontend/src/pages/user/RestaurantDetails.jsx');
    let detailsCode = fs.readFileSync(detailsPath, 'utf8');
    
    // First, ensure mealdb_mapped.json is imported
    if (!detailsCode.includes("import mealdb from '../../assets/mealdb_mapped.json'")) {
        detailsCode = detailsCode.replace("import React", "import mealdb from '../../assets/mealdb_mapped.json';\nimport React");
    }

    const replacementStr = `const getUniqueDishImage = (dishName, idx) => {
  let cleanKw = (dishName || 'food').toLowerCase().replace(/[^a-z0-9]/g, ' ').trim().split(' ')[0];
  let cat = 'food';
  if (cleanKw.includes('pizza')) cat = 'pizza';
  else if (cleanKw.includes('burger') || cleanKw.includes('mac')) cat = 'burger';
  else if (cleanKw.includes('chicken')) cat = 'chicken';
  else if (cleanKw.includes('beef') || cleanKw.includes('steak')) cat = 'beef';
  else if (cleanKw.includes('fish') || cleanKw.includes('salmon') || cleanKw.includes('prawn')) cat = 'seafood';
  else if (cleanKw.includes('cake') || cleanKw.includes('tart') || cleanKw.includes('pie') || cleanKw.includes('pudding') || cleanKw.includes('dessert') || cleanKw.includes('sweet')) cat = 'dessert';
  else if (cleanKw.includes('pasta') || cleanKw.includes('spaghetti') || cleanKw.includes('penne')) cat = 'pasta';
  else if (cleanKw.includes('salad') || cleanKw.includes('healthy')) cat = 'salad';
  else if (cleanKw.includes('curry') || cleanKw.includes('masala') || cleanKw.includes('tikka') || cleanKw.includes('indian')) cat = 'indian';
  else if (cleanKw.includes('noodle')) cat = 'noodles';
  else if (cleanKw.includes('sandwich') || cleanKw.includes('wrap') || cleanKw.includes('roll')) cat = 'sandwich';
  else if (cleanKw.includes('pork') || cleanKw.includes('bacon')) cat = 'pork';
  else if (cleanKw.includes('beverage') || cleanKw.includes('shake') || cleanKw.includes('coffee') || cleanKw.includes('tea')) cat = 'food';
  else if (mealdb[cleanKw]) cat = cleanKw;
  
  if (!mealdb[cat] || mealdb[cat].length === 0) cat = 'food';
  
  const arr = mealdb[cat];
  const seed = idx + 2000;
  return arr[seed % arr.length];
};`;
    
    const regex = /const getUniqueDishImage = \([\s\S]*?};/m;
    detailsCode = detailsCode.replace(regex, replacementStr);
    
    fs.writeFileSync(detailsPath, detailsCode);
    console.log("Updated RestaurantDetails.jsx to use MealDB.");

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

run();
