import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

import User from './models/User.js';
import Category from './models/Category.js';
import Restaurant from './models/Restaurant.js';
import Food from './models/Food.js';
import Coupon from './models/Coupon.js';
import Review from './models/Review.js';
import Settings from './models/Settings.js';
import Order from './models/Order.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/bitedash';

// Categories with HD unsplash images
const CATEGORIES_DATA = [
  { name: 'Pizza', icon: '🍕', filterTag: 'Pizza', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=400&fit=crop' },
  { name: 'Burgers', icon: '🍔', filterTag: 'Burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=400&fit=crop' },
  { name: 'Biryani', icon: '🍲', filterTag: 'Biryani', image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&h=400&fit=crop' },
  { name: 'North Indian', icon: '🍛', filterTag: 'North Indian', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=400&fit=crop' },
  { name: 'South Indian', icon: '🥞', filterTag: 'South Indian', image: 'https://images.unsplash.com/photo-1589301760014-d929f39ce9b1?w=400&h=400&fit=crop' },
  { name: 'Chinese', icon: '🍜', filterTag: 'Chinese', image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400&h=400&fit=crop' },
  { name: 'Rolls & Wraps', icon: '🌯', filterTag: 'Rolls', image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400&h=400&fit=crop' },
  { name: 'Healthy & Salads', icon: '🥗', filterTag: 'Healthy', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=400&fit=crop' },
  { name: 'Desserts', icon: '🍰', filterTag: 'Desserts', image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=400&fit=crop' },
  { name: 'Bakery & Cakes', icon: '🧁', filterTag: 'Bakery', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&h=400&fit=crop' },
  { name: 'Sandwich', icon: '🥪', filterTag: 'Sandwich', image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&h=400&fit=crop' },
  { name: 'Sushi & Asian', icon: '🍣', filterTag: 'Sushi', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&h=400&fit=crop' },
  { name: 'Beverages & Shakes', icon: '🥤', filterTag: 'Beverages', image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=400&h=400&fit=crop' },
  { name: 'Street Food', icon: '🥟', filterTag: 'Street Food', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&h=400&fit=crop' }
];

// Curated Cuisine Image Maps for high visual aesthetic
const CUISINE_IMAGES = {
  Pizza: [
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1590947132387-155cc02f3212?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&h=400&fit=crop'
  ],
  Burgers: [
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=600&h=400&fit=crop'
  ],
  Biryani: [
    'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&h=400&fit=crop'
  ],
  'North Indian': [
    'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=600&h=400&fit=crop'
  ],
  'South Indian': [
    'https://images.unsplash.com/photo-1589301760014-d929f39ce9b1?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&h=400&fit=crop'
  ],
  Chinese: [
    'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&h=400&fit=crop'
  ],
  'Rolls & Wraps': [
    'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&h=400&fit=crop'
  ],
  'Healthy & Salads': [
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=400&fit=crop'
  ],
  Desserts: [
    'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&h=400&fit=crop'
  ],
  Sandwich: [
    'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1619881589316-56c7f9e6b587?w=600&h=400&fit=crop'
  ],
  'Sushi & Asian': [
    'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=600&h=400&fit=crop'
  ],
  'Street Food': [
    'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1505253758473-96b4677a230d?w=600&h=400&fit=crop'
  ],
  'Beverages & Shakes': [
    'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=600&h=400&fit=crop'
  ]
};

// Full list of Delivery Restaurants matching Frontend Home.jsx
const RAW_RESTAURANTS = [
  { id: '6a378d3075182d5a15108fb2', name: 'The Burger Craft & Co.', rating: 4.8, costForTwo: 500, cuisineTypes: ['Burgers', 'Fast Food', 'Beverages'], deliveryTime: 25, offer: '50% OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&h=500&fit=crop' },
  { id: '6a378d3075182d5a15108fb4', name: 'La Piazza Woodfired', rating: 4.7, costForTwo: 800, cuisineTypes: ['Pizza', 'Italian', 'Pasta', 'Desserts'], deliveryTime: 35, offer: '', isVeg: true, image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&h=500&fit=crop' },
  { id: '6a378d3075182d5a15108fb6', name: 'Ninja Roll & Asian House', rating: 4.9, costForTwo: 900, cuisineTypes: ['Sushi', 'Asian', 'Healthy', 'Chinese'], deliveryTime: 30, offer: '50% OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800&h=500&fit=crop' },
  { id: '6a378d3075182d5a15108fb8', name: 'Royal Zaika & Kebabs', rating: 4.6, costForTwo: 700, cuisineTypes: ['Indian', 'Biryani', 'Rolls & Wraps'], deliveryTime: 40, offer: '', isVeg: false, image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&h=500&fit=crop' },
  { id: '6a378d3075182d5a15108fba', name: 'The Green Bowl Co.', rating: 4.7, costForTwo: 550, cuisineTypes: ['Salads & Healthy', 'Healthy', 'Beverages'], deliveryTime: 20, offer: '50% OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&h=500&fit=crop' },
  { id: '6a378d3075182d5a15108fbc', name: 'Velvet Crust Patisserie', rating: 4.8, costForTwo: 400, cuisineTypes: ['Desserts', 'Coffee', 'Beverages'], deliveryTime: 22, offer: '₹100 OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&h=500&fit=crop' },
  { id: '6a3985742dda42cff01c316f', name: 'Midnight Munchies (24/7)', rating: 4.8, costForTwo: 400, cuisineTypes: ['Burgers', 'Pizza', 'Beverages', 'Desserts'], deliveryTime: 25, offer: '₹100 OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&h=500&fit=crop' },
  { id: '6a3985752dda42cff01c3170', name: 'The 24x7 Sushi Bar', rating: 4.9, costForTwo: 1200, cuisineTypes: ['Sushi', 'Chinese', 'Asian'], deliveryTime: 35, offer: '50% OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=800&h=500&fit=crop' },
  { id: '6a3985752dda42cff01c3171', name: 'Awadh Express (24/7)', rating: 4.7, costForTwo: 600, cuisineTypes: ['Biryani', 'Indian', 'Rolls'], deliveryTime: 30, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4faa', name: 'Apna Sweets', rating: 4.4, costForTwo: 300, cuisineTypes: ['North Indian', 'Street Food', 'South Indian', 'Chinese', 'Desserts'], deliveryTime: 18, offer: '', isVeg: true, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fab', name: 'Hotel Shreemaya', rating: 4.4, costForTwo: 1000, cuisineTypes: ['North Indian', 'Mughlai', 'Chinese', 'Continental', 'Desserts'], deliveryTime: 43, offer: '₹100 OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fac', name: 'KFC', rating: 4.1, costForTwo: 400, cuisineTypes: ['Burgers', 'Fast Food', 'Rolls'], deliveryTime: 23, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fad', name: 'Chai Thikana', rating: 4.2, costForTwo: 200, cuisineTypes: ['Beverages', 'Sandwich', 'Street Food'], deliveryTime: 25, offer: '', isVeg: false, image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fae', name: "McDonald's", rating: 4.1, costForTwo: 400, cuisineTypes: ['Burgers', 'Fast Food', 'Beverages'], deliveryTime: 25, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4faf', name: 'Jain Mithai Bhandar', rating: 4.2, costForTwo: 200, cuisineTypes: ['Street Food', 'Sandwich', 'Desserts'], deliveryTime: 20, offer: '₹100 OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fb0', name: 'Natural Ice Cream', rating: 4.5, costForTwo: 200, cuisineTypes: ['Desserts', 'Beverages'], deliveryTime: 15, offer: '50% OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1563805042-7684c8e9e533?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fb4', name: "La Pino'z Pizza", rating: 4.2, costForTwo: 400, cuisineTypes: ['Pizza', 'Italian', 'Fast Food'], deliveryTime: 28, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fb5', name: "Domino's Pizza", rating: 4.1, costForTwo: 400, cuisineTypes: ['Pizza', 'Italian', 'Fast Food'], deliveryTime: 33, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fb7', name: 'Burger King', rating: 4.0, costForTwo: 400, cuisineTypes: ['Burgers', 'Fast Food'], deliveryTime: 20, offer: '50% OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fb8', name: 'Gurukripa Restaurant', rating: 4.1, costForTwo: 800, cuisineTypes: ['North Indian', 'Chinese', 'Desserts', 'Biryani'], deliveryTime: 25, offer: '50% OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fb9', name: 'Pizza Hut', rating: 4.2, costForTwo: 400, cuisineTypes: ['Pizza', 'Fast Food', 'Italian'], deliveryTime: 30, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fbb', name: 'The Belgian Waffle Co.', rating: 4.3, costForTwo: 300, cuisineTypes: ['Desserts', 'Bakery', 'Beverages'], deliveryTime: 30, offer: '50% OFF', isVeg: true, image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fbd', name: "Sam's Momos", rating: 4.1, costForTwo: 400, cuisineTypes: ['Street Food', 'Chinese', 'Rolls'], deliveryTime: 30, offer: '50% OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fbe', name: 'Nafees Restaurant', rating: 4.2, costForTwo: 800, cuisineTypes: ['North Indian', 'Biryani', 'Chinese'], deliveryTime: 43, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4feb', name: 'Behrouz Biryani', rating: 4.3, costForTwo: 600, cuisineTypes: ['Biryani', 'North Indian'], deliveryTime: 28, offer: '50% OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=800&h=500&fit=crop' },
  { id: '6a6b28a94aa9c5cbf3ac4fec', name: 'Subway', rating: 3.9, costForTwo: 400, cuisineTypes: ['Healthy', 'Sandwich', 'Rolls'], deliveryTime: 23, offer: '₹100 OFF', isVeg: false, image: 'https://images.unsplash.com/photo-1619881589316-56c7f9e6b587?w=800&h=500&fit=crop' }
];

// Dining Restaurants matching Frontend
const DINING_RESTAURANTS_DATA = [
  { id: '6a6d00000000000000000001', name: 'The Big Chill Cafe', rating: 4.8, location: 'Khan Market, New Delhi', distance: 4.2, costForTwo: 1500, cuisineTypes: ['Italian', 'Continental', 'Desserts'], image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&h=500&fit=crop', offer: 'Flat 15% OFF on Walk-in', isGold: true, hasOutdoorSeating: false, servesAlcohol: false, isOpenNow: true, isDining: true },
  { id: '6a6d00000000000000000002', name: 'Social Hauz Khas', rating: 4.4, location: 'Hauz Khas Village, New Delhi', distance: 7.8, costForTwo: 1200, cuisineTypes: ['North Indian', 'Chinese', 'Fast Food'], image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&h=500&fit=crop', offer: 'Happy Hours 4pm-8pm', isGold: true, hasOutdoorSeating: true, servesAlcohol: true, isOpenNow: true, isDining: true },
  { id: '6a6d00000000000000000003', name: 'Olive Bar & Kitchen', rating: 4.9, location: 'Mehrauli, New Delhi', distance: 12.5, costForTwo: 3500, cuisineTypes: ['Italian', 'European', 'Mediterranean'], image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800&h=500&fit=crop', offer: 'Complimentary Dessert', isGold: true, hasOutdoorSeating: true, servesAlcohol: true, isOpenNow: true, isDining: true },
  { id: '6a6d00000000000000000004', name: 'Farzi Cafe Connaught', rating: 4.5, location: 'Connaught Place, New Delhi', distance: 1.2, costForTwo: 2200, cuisineTypes: ['North Indian', 'Desserts'], image: 'https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&h=500&fit=crop', offer: 'Pro Flat 25% OFF', isGold: true, hasOutdoorSeating: true, servesAlcohol: true, isOpenNow: true, isDining: true },
  { id: '6a6d00000000000000000005', name: 'Plum by Bent Chair', rating: 4.6, location: 'Aerocity, New Delhi', distance: 15.0, costForTwo: 2000, cuisineTypes: ['Sushi & Asian', 'Chinese'], image: 'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=800&h=500&fit=crop', offer: '1+1 on Sushi', isGold: true, hasOutdoorSeating: false, servesAlcohol: true, isOpenNow: true, isDining: true },
  { id: '6a6d00000000000000000006', name: 'Diggin Chanakyapuri', rating: 4.3, location: 'Chanakyapuri, New Delhi', distance: 5.5, costForTwo: 1400, cuisineTypes: ['Italian', 'Beverages'], image: 'https://images.unsplash.com/photo-1525610553991-2bede1a236e2?w=800&h=500&fit=crop', offer: 'Free Coffee with Pizza', isGold: false, hasOutdoorSeating: true, servesAlcohol: false, isOpenNow: true, isDining: true }
];

// Helper to generate dynamic authentic dishes based on cuisine
const createDishesForRestaurant = (restaurantId, cuisineList, categoriesMap) => {
  const dishes = [];

  const addDish = (name, price, isVeg, cuisineKey, desc, badge = 'Popular') => {
    const images = CUISINE_IMAGES[cuisineKey] || CUISINE_IMAGES['North Indian'];
    const selectedImg = images[Math.floor(Math.random() * images.length)];
    const categoryDoc = categoriesMap[cuisineKey] || categoriesMap['North Indian'];

    dishes.push({
      name,
      description: desc || `Authentic and savory ${name} crafted with fresh ingredients and chef secret recipes.`,
      price,
      image: selectedImg,
      isVeg,
      rating: parseFloat((4.2 + Math.random() * 0.7).toFixed(1)),
      category: categoryDoc?._id,
      categoryName: categoryDoc?.name || 'North Indian',
      restaurant: restaurantId,
      inStock: true,
      badge,
      mood: ['comfort', 'party'],
      dietGoal: isVeg ? ['low-cal'] : ['high-protein'],
      calories: Math.floor(350 + Math.random() * 300),
      ingredients: ['Chef Selection', 'Fresh Herbs', 'Signature Spice Blend']
    });
  };

  // Generate 4 to 6 items matching restaurant cuisines
  if (cuisineList.some(c => /burger|fast food/i.test(c))) {
    addDish('Signature Truffle Patty Burger', 299, true, 'Burgers', 'Toasted brioche bun, portobello truffle patty, cheddar cheese.', 'Bestseller');
    addDish('Double Crunch Smoked Chicken Burger', 349, false, 'Burgers', 'Crispy fried chicken breast, chipotle mayo, dill pickles.', 'Chef Special');
  }
  if (cuisineList.some(c => /pizza|italian/i.test(c))) {
    addDish('Woodfired Neapolitan Margherita', 399, true, 'Pizza', 'Slow fermented dough, San Marzano tomatoes, fresh buffalo mozzarella.', 'Bestseller');
    addDish('Spicy Paneer Tikka Feast Pizza', 449, true, 'Pizza', 'Tandoori paneer cubes, crisp bell peppers, spicy marinara.', 'Must Try');
  }
  if (cuisineList.some(c => /biryani|mughlai|indian/i.test(c))) {
    addDish('Royal Awadhi Dum Biryani', 380, false, 'Biryani', 'Aromatic basmati rice cooked on dum with saffron and tender marinated meat.', 'Bestseller');
    addDish('Paneer Makhani Butter Masala Box', 320, true, 'North Indian', 'Cottage cheese cubes simmered in creamy makhani gravy with butter naan.', 'Popular');
  }
  if (cuisineList.some(c => /chinese|asian|sushi/i.test(c))) {
    addDish('Wok Tossed Hakka Noodles & Dimsums', 260, true, 'Chinese', 'Fresh hand-pulled egg noodles with stir fried vegetables and chilli garlic.', 'Must Try');
    addDish('Salmon & Cream Cheese Sushi Roll', 490, false, 'Sushi & Asian', 'Fresh salmon roll, avocado, seasoned sushi rice, toasted nori.', 'Chef Special');
  }
  if (cuisineList.some(c => /healthy|salad|sandwich/i.test(c))) {
    addDish('Quinoa Avocado Power Salad Bowl', 280, true, 'Healthy & Salads', 'Organic greens, sliced ripe avocado, roasted pumpkin seeds, citrus vinaigrette.', 'Healthy Choice');
    addDish('Grilled Pesto Veggie Multigrain Sandwich', 210, true, 'Sandwich', 'Charred zucchini, bell peppers, melted gouda and fresh basil pesto.', 'Popular');
  }
  if (cuisineList.some(c => /dessert|bakery|ice cream/i.test(c))) {
    addDish('Belgian Dark Chocolate Lava Cake', 220, true, 'Desserts', 'Molten chocolate center served warm with Madagascar vanilla gelato.', 'Bestseller');
  }
  if (cuisineList.some(c => /street food/i.test(c))) {
    addDish('Indori Dahi Chaat & Khasta Kachori', 140, true, 'Street Food', 'Crispy lentil kachori topped with sweet whipped curd, tamarind & mint chutney.', 'Bestseller');
  }

  // Ensure every restaurant has at least 3 dishes
  if (dishes.length < 3) {
    addDish('House Special Platter', 350, true, 'North Indian', 'Curated chef special combo with artisan accompaniments.', 'Chef Special');
    addDish('Artisanal Beverage Cooler', 150, true, 'Beverages & Shakes', 'Refreshing iced citrus beverage with mint and soda.', 'Popular');
    addDish('Gourmet Dessert Delice', 180, true, 'Desserts', 'Decadent sweet treat prepared fresh in-house.', 'Must Try');
  }

  return dishes;
};

export const seedDatabase = async () => {
  try {
    console.log('Connecting to MongoDB database for seeding...');
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB connection established successfully.');

    // 1. Seed Global Settings
    await Settings.deleteMany({});
    await Settings.create({
      siteTitle: 'Appsica Food Delivery',
      adminHeaderText: 'Appsica Admin Portal',
      adminHeaderColor: '#f43f5e',
      primaryColor: '#f43f5e',
      faviconUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=64&h=64&fit=crop',
      logoUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=128&h=128&fit=crop',
      deliveryFee: 40,
      taxRate: 5,
      codCharge: 15,
      minOrderAmount: 149
    });
    console.log('✔ Global Settings seeded');

    // 2. Seed Users
    const defaultPassword = 'password123';
    await User.deleteMany({});

    const adminUser = await User.create({
      name: 'Appsica Admin',
      email: 'admin@appsica.com',
      password: defaultPassword,
      role: 'admin',
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
      phone: '+91 9876543210'
    });

    const partnerUser = await User.create({
      name: 'Rajesh Sharma (Partner)',
      email: 'partner@appsica.com',
      password: defaultPassword,
      role: 'partner',
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop',
      phone: '+91 9876543211'
    });

    const deliveryUser = await User.create({
      name: 'Vikas Rider',
      email: 'delivery@appsica.com',
      password: defaultPassword,
      role: 'delivery',
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop',
      phone: '+91 9876543212',
      kyc: {
        status: 'approved',
        pan: 'ABCDE1234F',
        aadhar: '123456789012',
        license: 'DL-IND-452001'
      },
      bankDetails: {
        bankName: 'HDFC Bank',
        accountHolderName: 'Vikas Rider',
        accountNumber: '50100234567890',
        ifscCode: 'HDFC0001234'
      }
    });

    const customerUser = await User.create({
      name: 'Tarun Patel',
      email: 'user@appsica.com',
      password: defaultPassword,
      role: 'user',
      isVerified: true,
      avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&h=200&fit=crop',
      phone: '+91 9876543213',
      loyalty: {
        coins: 450,
        level: 'Silver',
        badges: ['First Order', 'Lucky Spinner', 'Food Critic'],
        lastSpin: null
      },
      addresses: [
        {
          label: 'Home',
          street: 'Flat 402, Royal Palms, New Palasia',
          city: 'Indore',
          state: 'MP',
          zipCode: '452001',
          coordinates: { lat: 22.7196, lng: 75.8577 }
        },
        {
          label: 'Work',
          street: 'Crystal IT Park, Ring Road',
          city: 'Indore',
          state: 'MP',
          zipCode: '452014',
          coordinates: { lat: 22.6888, lng: 75.8711 }
        }
      ]
    });
    console.log('✔ Users seeded (Admin, Partner, Delivery, Customer)');

    // 3. Seed Categories
    await Category.deleteMany({});
    const createdCategories = await Category.insertMany(CATEGORIES_DATA);
    const categoryMap = {};
    createdCategories.forEach(c => { categoryMap[c.name] = c; });
    console.log(`✔ Categories seeded (${createdCategories.length} items)`);

    // 4. Seed All Restaurants (Delivery + Dining)
    await Restaurant.deleteMany({});
    
    const allRestaurantsToCreate = [
      ...RAW_RESTAURANTS.map(r => ({
        _id: r.id,
        name: r.name,
        description: `${r.name} offers signature ${r.cuisineTypes.join(', ')} prepared with gourmet ingredients.`,
        bannerImage: r.image,
        image: r.image,
        photos: [r.image],
        rating: r.rating,
        reviewsCount: Math.floor(Math.random() * 2000) + 200,
        costForTwo: r.costForTwo,
        cuisineTypes: r.cuisineTypes,
        deliveryTime: r.deliveryTime,
        distance: parseFloat((1.0 + Math.random() * 4.5).toFixed(1)),
        offer: r.offer,
        isVeg: r.isVeg,
        featured: true,
        isPromoted: Math.random() > 0.6,
        isDining: false,
        owner: partnerUser._id,
        address: { street: '12 MG Road, South Tukoganj', city: 'Indore', state: 'MP', zipCode: '452001' }
      })),
      ...DINING_RESTAURANTS_DATA.map(r => ({
        _id: r.id,
        name: r.name,
        description: `Fine dining experience at ${r.name}, located in ${r.location}.`,
        bannerImage: r.image,
        image: r.image,
        photos: [r.image],
        rating: r.rating,
        reviewsCount: Math.floor(Math.random() * 3000) + 500,
        costForTwo: r.costForTwo,
        cuisineTypes: r.cuisineTypes,
        deliveryTime: 30,
        distance: r.distance,
        offer: r.offer,
        isVeg: false,
        featured: true,
        isPromoted: true,
        isDining: true,
        isGold: r.isGold,
        hasOutdoorSeating: r.hasOutdoorSeating,
        servesAlcohol: r.servesAlcohol,
        isOpenNow: r.isOpenNow,
        location: r.location,
        owner: partnerUser._id,
        address: { street: r.location, city: 'Indore', state: 'MP', zipCode: '452001' }
      }))
    ];

    const createdRestaurants = await Restaurant.insertMany(allRestaurantsToCreate);
    console.log(`✔ Restaurants seeded (${createdRestaurants.length} items: delivery & dining)`);

    // 5. Seed Food Dishes across restaurants
    await Food.deleteMany({});
    let allDishes = [];
    for (const res of createdRestaurants) {
      const dishes = createDishesForRestaurant(res._id, res.cuisineTypes || [], categoryMap);
      allDishes.push(...dishes);
    }
    const createdFoods = await Food.insertMany(allDishes);
    console.log(`✔ Food dishes seeded (${createdFoods.length} items)`);

    // 6. Seed Coupons
    await Coupon.deleteMany({});
    const couponsData = [
      {
        code: 'WELCOME50',
        discountPercent: 50,
        maxDiscount: 150,
        minOrderValue: 199,
        validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        description: '50% OFF up to ₹150 on your first order.'
      },
      {
        code: 'SAVE100',
        discountPercent: 20,
        maxDiscount: 100,
        minOrderValue: 399,
        validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        description: 'Flat ₹100 OFF on orders above ₹399.'
      },
      {
        code: 'APPSICA20',
        discountPercent: 20,
        maxDiscount: 80,
        minOrderValue: 249,
        validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        description: '20% OFF on all gourmet meals.'
      },
      {
        code: 'SPIN10',
        discountPercent: 10,
        maxDiscount: 50,
        minOrderValue: 200,
        validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        description: 'Spin & Win 10% Discount Prize'
      }
    ];
    await Coupon.insertMany(couponsData);
    console.log('✔ Coupons seeded');

    // 7. Seed Social Reviews
    await Review.deleteMany({});
    const sampleReviews = [
      {
        user: customerUser._id,
        restaurant: createdRestaurants[0]._id,
        rating: 5,
        comment: 'The Truffle Mushroom Burger was out of this world! Melted cheddar and freshly toasted brioche.',
        foodPhoto: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&h=500&fit=crop',
        likes: [adminUser._id],
        comments: [
          { user: partnerUser._id, userName: 'The Burger Craft Team', text: 'Thank you so much Tarun! Glad you enjoyed it.' }
        ]
      },
      {
        user: customerUser._id,
        restaurant: createdRestaurants[1]._id,
        rating: 5,
        comment: 'Real Italian woodfired pizza! The burrata cheese is so creamy and fresh.',
        foodPhoto: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&h=500&fit=crop',
        likes: [],
        comments: []
      }
    ];
    await Review.insertMany(sampleReviews);
    console.log('✔ Social Reviews seeded');

    // 8. Seed Demo Orders
    await Order.deleteMany({});
    const sampleOrders = [
      {
        user: customerUser._id,
        restaurant: createdRestaurants[0]._id,
        items: [
          { food: createdFoods[0]._id, quantity: 2, price: createdFoods[0].price },
          { food: createdFoods[1]._id, quantity: 1, price: createdFoods[1].price }
        ],
        deliveryAddress: {
          street: 'Flat 402, Royal Palms, New Palasia',
          city: 'Indore',
          state: 'MP',
          zipCode: '452001'
        },
        billDetails: {
          subtotal: 947,
          deliveryFee: 0,
          tax: 47,
          codCharge: 0,
          discount: 100,
          grandTotal: 894
        },
        paymentDetails: {
          method: 'upi',
          gateway: 'razorpay',
          status: 'completed',
          paymentId: 'pay_mock_123456789'
        },
        status: 'delivered',
        deliveryPartner: deliveryUser._id,
        deliveryCoordinates: { lat: 22.7196, lng: 75.8577 },
        deliveredAt: new Date(Date.now() - 3600000)
      }
    ];
    await Order.insertMany(sampleOrders);
    console.log('✔ Demo Orders seeded');

    console.log('\n=========================================');
    console.log('🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('=========================================\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    process.exit(1);
  }
};

seedDatabase();
