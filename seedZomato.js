import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import Restaurant from './models/Restaurant.js';

const rawData = `Restaurant Card
50% OFF

Apna Sweets
4.4
North Indian, Street Food, South Indian, Chinese, Pizza, Fast Food, Desserts, Beverages

₹150 for one

18 min

Restaurant Card
50% OFF

Hotel Shreemaya
4.4
North Indian, Mughlai, Chinese, Continental, Desserts, Beverages

₹500 for one

43 min

Promoted
Restaurant Card
50% OFF

KFC
4.1
Burger, Fast Food, Rolls

₹200 for one

23 min

Promoted
Restaurant Card
₹60 OFF

Chai Thikana
4.2
Tea, Coffee, Shake, Beverages, Sandwich, Fast Food, Street Food

₹100 for one

25 min

Restaurant Card
50% OFF

McDonald's
4.1
Burger, Fast Food, Beverages

₹200 for one

25 min

Promoted
Restaurant Card
₹75 OFF

Jain Mithai Bhandar
4.2
Mithai, Street Food, Sandwich

₹100 for one

20 min

Restaurant Card
50% OFF

Natural Ice Cream
4.5
Ice Cream

₹100 for one

15 min

Promoted
Restaurant Card
50% OFF

Top N Town Ice Cream
4.2
Ice Cream, Kulfi

₹40 for one

15 min

Promoted
Restaurant Card
30% OFF

Janta Kachori - SGSITS Wale
4.1
Street Food, Sandwich, Pizza, Fast Food, Shake, Beverages

₹100 for one

25 min

Restaurant Card
₹120 OFF

Saify Hotel
3.9
North Indian

₹200 for one

18 min

Restaurant Card
50% OFF

La Pino'z Pizza
4.2
Pizza, Italian, Fast Food, Mexican, Pasta

₹200 for one

28 min

Restaurant Card
₹100 OFF

Domino's Pizza
4.1
Pizza, Italian, Pasta, Fast Food

₹200 for one

33 min

Restaurant Card
50% OFF

Tinku's
4.2
Wraps, Sandwich, Pizza, Pasta, Fast Food, Coffee, Shake, Juices

₹200 for one

25 min

Restaurant Card
50% OFF

Burger King
4.0
Burger

₹200 for one

20 min

Restaurant Card
₹100 OFF

Gurukripa Restaurant
4.1
North Indian, Chinese, Desserts, Beverages, Biryani

₹400 for one

25 min

Restaurant Card
50% OFF

Pizza Hut
4.2
Pizza, Fast Food, Italian

₹200 for one

30 min

Restaurant Card
₹100 OFF

The pizza Vodka
3.8
Pizza

₹200 for one

28 min

Restaurant Card
50% OFF

The Belgian Waffle Co.
4.3
Waffle, Pancake, Ice Cream, Desserts, Beverages

₹150 for one

30 min

Restaurant Card
₹100 OFF

99 Rotiwala
3.5
North Indian, Chinese, Kebab, Biryani, Beverages

₹150 for one

35 min

Restaurant Card
₹75 OFF

Sam's Momos
4.1
Street Food, Chinese, Rolls, Momos, Shawarma, Beverages

₹200 for one

30 min

Restaurant Card
₹150 OFF

Nafees Restaurant
4.2
North Indian, Mughlai, Chinese, Kebab, Seafood, Biryani, Desserts, Beverages

₹400 for one

43 min

Restaurant Card
MBA Thaliwalaa
3.8
Waffle, North Indian, Chinese

₹150 for one

28 min

Restaurant Card
Burger Farm
4.2
Fast Food, Beverages

₹150 for one

29 min

Restaurant Card
Rajhans Dal Bafle - Since 1975
4.3
North Indian

₹200 for one

15 min

Restaurant Card
Oye24
3.9
North Indian, Street Food, Chinese, Fast Food, Pizza

₹200 for one

23 min

Restaurant Card
Karnawat Bhojan Prasadi
4.1
North Indian, South Indian, Chinese, Sandwich, Pizza, Fast Food, Shake, Beverages

₹150 for one

24 min

Restaurant Card
Shreemaya Celebration
4.3
North Indian, South Indian, Chinese, Continental, Fast Food, Beverages, Burger

₹350 for one

35 min

Restaurant Card
Shree Leela Kitchen
4.1
North Indian, Chinese, Biryani, Desserts, Beverages

₹300 for one

24 min

Restaurant Card
Hyderabadi Chicken Biryani Point
3.8
Biryani, North Indian, Fast Food

₹200 for one

20 min

Restaurant Card
JMB
4.5
Mithai, North Indian, Chinese, Fast Food, Street Food

₹150 for one

23 min

Restaurant Card
Vijay Shree Sandwich And Juice Center
4.2
Fast Food, Sandwich, Beverages, Shake, Pizza, Sichuan

₹150 for one

30 min

Restaurant Card
Apna Ghar
3.8
North Indian, Street Food, Beverages

₹400 for one

30 min

Restaurant Card
Namo Sandwich
4.1
Sandwich, Burger, Ice Cream, Beverages

₹200 for one

35 min

Restaurant Card
₹100 OFF

Dutt Guru Kripa
4.3
North Indian, Chinese, Fast Food, Desserts, Beverages

₹350 for one

29 min

Restaurant Card
₹75 OFF

Pandit Food Service
3.8
North Indian, Chinese, Rajasthani

₹100 for one

35 min

Restaurant Card
₹100 OFF

Thali Company
3.6
North Indian

₹150 for one

34 min

Restaurant Card
₹100 OFF

Chai Sutta Bar
3.7
Chinese, Burger, Coffee, Fast Food, Sandwich, Street Food

₹150 for one

25 min

Restaurant Card
₹100 OFF

Nanaksar Dhaba
4.0
North Indian

₹150 for one

25 min

Restaurant Card
₹75 OFF

Vijay Chaat House
4.5
Street Food, Mithai, Beverages

₹100 for one

15 min

Restaurant Card
₹100 OFF

Jain Momos
4.3
Momos

₹100 for one

28 min

Restaurant Card
₹100 OFF

Dev's Bakery
4.3
Bakery

₹150 for one

20 min

Restaurant Card
₹100 OFF

Hatims Kebabs And Biryani Corner
4.0
North Indian, Biryani, Kebab, Shawarma

₹150 for one

25 min

Restaurant Card
₹100 OFF

Kolkata Roll Chinese Chaska 56 Dukan
4.2
Rolls, Fast Food, Chinese, Sichuan

₹100 for one

28 min

Restaurant Card
₹100 OFF

Yummy Shree Sandwich
4.2
Fast Food, Street Food, Beverages, Sandwich, Sichuan

₹100 for one

30 min

Restaurant Card
50% OFF

Pizza Nest
4.2
Pizza, Burger, Sandwich, Fast Food

₹100 for one

30 min

Restaurant Card
₹100 OFF

Mota Bhaii Indian Kitchen
4.3
North Indian, Chinese, Street Food

₹200 for one

30 min

Restaurant Card
50% OFF

RollsKing
4.2
Rolls, Fast Food

₹150 for one

30 min

Restaurant Card
₹100 OFF

HTL Cafe - Hum Tum Aur Lamhe
4.0
Burger, Cafe, Coffee, Fast Food, Pasta, Pizza, Sandwich

₹250 for one

43 min

Restaurant Card
₹100 OFF

Johny Hot Dog
4.4
Fast Food, Hot dogs, Street Food

₹100 for one

23 min

Restaurant Card
₹100 OFF

Dr. Joos Cafe
4.1
Wraps, Street Food, Sandwich, Juices, Burger, Momos

₹200 for one

29 min

Restaurant Card
₹60 OFF

DB Chinese
3.8
Chinese, South Indian, Fast Food

₹100 for one

24 min

Restaurant Card
₹100 OFF

Theobroma
4.3
Bakery

₹200 for one

18 min

Restaurant Card
₹100 OFF

Sams Momos And Rolls
3.9
Street Food, Sandwich, Chinese

₹150 for one

25 min

Restaurant Card
50% OFF

Shiva Chinese Wok
4.1
Chinese, Fast Food, Pasta, Thai, Indo-Chinese

₹200 for one

30 min

Restaurant Card
₹120 OFF

Tea Bar Pocket Cafe
4.0
Tea, Chinese, Burger, Sandwich, Pizza, Momos, Street Food, Shake

₹150 for one

33 min

Restaurant Card
₹100 OFF

Ice Balls & Slice Square
4.3
Sandwich, Fast Food

₹100 for one

25 min

Restaurant Card
₹100 OFF

Vijayshree Sandwich
4.3
Sandwich, Pizza, Burger, Fast Food, Street Food, Juices, Shake, Beverages

₹100 for one

24 min

Restaurant Card
₹120 OFF

Martino'z Pizza
4.0
Pizza, Fast Food, Mexican

₹200 for one

30 min

Restaurant Card
50% OFF

Om Namkeen
4.5
Street Food

₹100 for one

20 min

Restaurant Card
50% OFF

The Waffle Co.
3.6
Waffle

₹300 for one

35 min

Restaurant Card
50% OFF

The Pizza Project By Oven Story
4.1
Pizza

₹100 for one

35 min

Restaurant Card
50% OFF

Keventers - Milkshakes & Waffles
4.0
Shake, Beverages, Desserts

₹200 for one

30 min

Restaurant Card
50% OFF

Pijjo
4.0
Pizza, Burger, Sandwich, Street Food, Waffle, Beverages

₹100 for one

30 min

Restaurant Card
₹120 OFF

Pishori Restaurant
4.2
North Indian, Mughlai, Kebab, Biryani, Chinese, Seafood

₹400 for one

30 min

Restaurant Card
50% OFF

Fantasy Bakery & Cafe
4.3
Cafe, Coffee, Beverages, Fast Food, Continental, North Indian, Chinese, Bakery

₹400 for one

28 min

Restaurant Card
50% OFF

Behrouz Biryani
4.3
Biryani, Kebab, North Indian

₹300 for one

28 min

Restaurant Card
50% OFF

Subway
3.9
Healthy Food, Sandwich, Fast Food, Wraps, Salad, Beverages

₹200 for one

23 min

Restaurant Card
₹60 OFF

Biryani On Wheels
3.4
Biryani, North Indian, Mughlai

₹150 for one

20 min

Restaurant Card
50% OFF

Granny's Thaliwala
3.7
North Indian, Street Food, Chinese

₹200 for one

28 min

Restaurant Card
Frullato
4.3
Shake, Beverages

₹150 for one

24 min

Restaurant Card
JMB - Jain Mithai Bhandar
4.0
Mithai, North Indian, South Indian, Chinese, Sandwich, Fast Food, Street Food, Beverages

₹200 for one

20 min

Restaurant Card
Bhartiya Dal Bafala
4.0
North Indian

₹100 for one

15 min

Restaurant Card
Guru Ji Khalsa Dhaba
3.6
North Indian, Chinese

₹100 for one

25 min

Restaurant Card
The Coffee Concept
4.1
Cafe, Coffee, North Indian, Fast Food, Sandwich, Chinese, Shake, Beverages

₹300 for one

23 min

Restaurant Card
The Krishnam Cafe
3.8
South Indian, Chinese, Sandwich, Pizza, Burger, Shake, Momos, Beverages

₹150 for one

30 min

Restaurant Card
Frutful
4.3
Healthy Food, Salad, Juices

₹200 for one

33 min

Restaurant Card
Dream Pizza
3.5
Pizza, Fast Food, Street Food, Shake

₹100 for one

46 min

Restaurant Card
99 Rotiwala LIG
4.0
North Indian

₹200 for one

35 min

Restaurant Card
BJT Ke Samose Restaurant
4.2
North Indian, Burger, Sandwich, Beverages, Pasta, Pizza, Street Food, Fast Food

₹100 for one

25 min

Restaurant Card
Faasos - Wraps, Rolls & Shawarma
4.2
Rolls, Wraps, Shawarma

₹200 for one

30 min

Restaurant Card
Maharaja Kachori Corner
4.2
Street Food

₹40 for one

15 min

Restaurant Card
Shawarma Grill & Momo Station
3.9
Shawarma, Fast Food, Momos, Lebanese, Rolls, Beverages

₹150 for one

45 min

Restaurant Card
Vinay Hotel
3.9
North Indian, Mughlai, Seafood

₹200 for one

18 min

Restaurant Card
Dawar Restaurant
3.5
North Indian, Chinese

₹150 for one

28 min

Restaurant Card
WOW! Momo
4.0
Momos, Chinese, Fast Food, Asian, Beverages

₹150 for one

25 min

Restaurant Card
TeaFlix - The Mood Changer
4.0
Beverages, Cafe, Fast Food, Tea, American, Chinese, Italian, Street Food

₹100 for one

41 min

Restaurant Card
Pizza History
3.9
Pizza, Fast Food, Chinese

₹150 for one

35 min

Restaurant Card
Baskin Robbins - Ice Cream Desserts
4.2
Ice Cream, Desserts, Shake, Beverages

₹200 for one

19 min

Restaurant Card
Mumbai Vada Pav
4.2
Street Food

₹100 for one

23 min

Restaurant Card
Mahadev Restaurant
4.3
North Indian, Chinese, Street Food, Desserts

₹150 for one

14 min

Restaurant Card
Nema Kulfi and Gajak 56 Dukan
4.2
Ice Cream, Desserts, Shake, North Indian, South Indian

₹40 for one

23 min

Restaurant Card
Olio - The Wood Fired Pizzeria
4.1
Pizza

₹100 for one

30 min

Restaurant Card
Shree Nakoda Dham Bhojnalay
4.4
North Indian

₹100 for one

20 min

Restaurant Card
₹100 OFF

The New York Pizza
3.7
Pizza, Burger, Fast Food, Beverages, Waffle

₹200 for one

35 min

Restaurant Card
₹100 OFF

Indian Coffee House
4.3
South Indian, North Indian, Chinese, Beverages

₹200 for one

30 min

Restaurant Card
₹75 OFF

New Agrawal Sweets
4.1
Street Food

₹150 for one

20 min

Restaurant Card
₹100 OFF

Thalaiva Biryani
4.2
Biryani

for one

30 min

Restaurant Card
₹100 OFF

Mumbai Vada Pav
4.1
Maharashtrian, Street Food, Fast Food, Beverages

₹100 for one

19 min

Restaurant Card
₹120 OFF

Eibaa's Kitchen
4.1
North Indian, Mughlai, Biryani, Seafood

₹250 for one

25 min

Restaurant Card
₹100 OFF

Agrawal Sweets
4.4
Mithai, Desserts

₹100 for one

13 min

Restaurant Card
₹100 OFF

Chick-N-Serve
4.1
Fast Food, Lebanese, Arabic

₹200 for one

24 min

Restaurant Card
₹75 OFF

Chai Story
4.0
Tea, Fast Food, Indo-Chinese

₹100 for one

30 min

Restaurant Card
₹60 OFF

G9 Dhaba And Restaurant
3.7
Street Food, North Indian

₹150 for one

39 min

Restaurant Card
₹100 OFF

Oven Story Pizza
4.4
Pizza, Italian, Pasta

₹250 for one

39 min

Restaurant Card
₹60 OFF

Chinese King
3.8
Chinese, South Indian

₹150 for one

25 min

Restaurant Card
50% OFF

Chinese History
4.0
Chinese, Sichuan

₹150 for one

40 min

Restaurant Card
50% OFF

Pizzashot
3.7
Burger, Fast Food, Pasta, Pizza, Beverages, Street Food

₹150 for one

30 min

Restaurant Card
₹60 OFF

Bapu Ki Kutia
4.0
North Indian, Street Food

₹400 for one

30 min

Restaurant Card
50% OFF

Rasgulla House
4.4
Mithai

₹40 for one

20 min

Restaurant Card
₹75 OFF

Idli Hut
4.2
South Indian, Chinese, Fast Food, Street Food, Shake, Beverages

₹200 for one

25 min

Restaurant Card
50% OFF

Hungry Den
4.1
Sandwich, Fast Food, Momos, Street Food, Shake

₹100 for one

40 min

Restaurant Card
50% OFF

Shreemaya Bakery
4.5
Bakery, Desserts

₹150 for one

19 min

Restaurant Card
₹75 OFF

NBC - Nothing Before Coffee
4.1
Cafe, Coffee, Beverages, Street Food, Desserts

₹200 for one

30 min

Restaurant Card
50% OFF

Shree RajaRam Dhaba
4.2
North Indian

₹100 for one

24 min

Restaurant Card
₹100 OFF

Ashirwad Hotel
4.0
North Indian

₹150 for one

41 min

Restaurant Card
50% OFF

Sweet Truth - Cake and Desserts
4.3
Desserts, Bakery, Ice Cream

₹250 for one

24 min

Restaurant Card
50% OFF

Ravi Alpahar
4.3
Street Food, Fast Food

₹150 for one

14 min

Restaurant Card
La Berry Patisserie
4.2
Bakery, Desserts

₹250 for one

19 min

Restaurant Card
Shyam Sandwich
4.0
North Indian, Street Food, Fast Food, Beverages

₹150 for one

25 min

Restaurant Card
Upper Deck Cafe
3.7
Chinese, Pizza, Sandwich

₹150 for one

33 min

Restaurant Card
WOW! Chicken by WOW! Momo
3.8
Burger, American, Fast Food

₹200 for one

29 min

Restaurant Card
Four Buddies Cafe
4.1
Pizza, Burger, Fast Food, Street Food

₹100 for one

35 min

Restaurant Card
Dabba & Co
4.0
North Indian

for one

25 min

Restaurant Card
Cafe Udipi
4.2
South Indian

₹200 for one

20 min

Restaurant Card
Shree Leela Hotdog
4.4
Street Food, Sandwich

₹100 for one

18 min

Restaurant Card
Cafe J3 - Jain Jinvani Junction
3.6
Pizza, Sandwich, Burger, Fast Food, Street Food, Coffee, Shake, Beverages

₹200 for one

43 min

Restaurant Card
99 Chickenwala
3.5
North Indian

₹100 for one

23 min

Restaurant Card
Shyam Sandwich
4.1
Sandwich, Pizza, Burger, Fast Food, Street Food, Chinese, Beverages

₹200 for one

25 min

Restaurant Card
Bholenath Vadapav
4.3
Street Food

₹100 for one

24 min

Restaurant Card
₹100 OFF

Gulzar Restaurant
4.2
North Indian, Mughlai

₹200 for one

23 min

Restaurant Card
₹100 OFF

House Of Biryani
3.6
Biryani, North Indian, Kebab

₹300 for one

25 min

Restaurant Card
50% OFF

Kabhi B - Bakery & Cafe
4.1
Bakery, Desserts, Fast Food, Street Food, Beverages

₹350 for one

24 min

Restaurant Card
₹60 OFF

MH Burger House
3.8
Burger, Fast Food

₹150 for one

29 min

Restaurant Card
₹100 OFF

South Udupi
4.1
South Indian, Pizza, Sandwich, Street Food, Beverages

₹100 for one

25 min

Restaurant Card
₹100 OFF

The Biryani Life
4.1
Biryani, Mughlai

₹200 for one

30 min

Restaurant Card
₹100 OFF

Frullato
4.3
Shake

₹100 for one

30 min

Restaurant Card
₹100 OFF

Cakes 365
4.1
Bakery, Fast Food, Street Food, Shake, Coffee

₹150 for one

25 min

Restaurant Card
₹100 OFF

Mahakal Chat Corner
4.0
Street Food

₹40 for one

15 min

Restaurant Card
₹100 OFF

Veg Legacy
3.9
North Indian, Chinese, Fast Food

₹150 for one

30 min

Restaurant Card
₹100 OFF

Monu Gyaniji Ka Dhaba
4.0
North Indian, Chinese, Fast Food, Desserts, Beverages

₹150 for one

30 min

Restaurant Card
₹100 OFF

Top N Town Ice Cream
4.3
Ice Cream, Desserts

₹150 for one

20 min

Restaurant Card
50% OFF

99 Parathas
3.6
North Indian, Biryani, Chinese, Sandwich, Street Food

₹100 for one

30 min

Restaurant Card
50% OFF

Zuby's Fast 'N' Foodious
4.3
Fast Food, Burger, Sandwich, Beverages

₹200 for one

30 min

Restaurant Card
50% OFF

Cakes N Craft
4.2
Bakery, Desserts

₹200 for one

20 min

Restaurant Card
50% OFF

Shahi Khaman - Jalaram Farsan
4.3
Street Food, Gujarati

₹100 for one

15 min

Restaurant Card
50% OFF

Prashant Nashta Corner
4.2
North Indian, South Indian, Street Food, Desserts, Beverages

₹100 for one

20 min

Restaurant Card
₹75 OFF

Just Paratha
4.1
North Indian, Fast Food, Shake

₹150 for one

35 min

Restaurant Card
₹100 OFF

Tealogy
4.0
Tea, Coffee, Shake, Beverages, Sandwich, Pizza, Burger, Cafe

₹100 for one

35 min

Restaurant Card
50% OFF

Kolkata Roll - Chiniese Food
4.0
Rolls, Chinese, Biryani, Shawarma, Sichuan, Momos, Fast Food

₹150 for one

28 min

Restaurant Card
50% OFF

Burger Maker World
4.0
Burger, Fast Food, Sandwich, Chinese, North Indian, Pizza, Bakery, Beverages

₹200 for one

43 min

Restaurant Card
₹60 OFF

Young Tarang
3.9
North Indian, Street Food, Chinese, Pizza, Sandwich, Fast Food, Ice Cream

₹150 for one

28 min

Restaurant Card
₹100 OFF

Guru Restaurant
3.7
North Indian

₹100 for one

25 min

Restaurant Card
₹100 OFF

The Pizza Paradise
4.2
Pizza

₹150 for one

34 min

Restaurant Card
₹100 OFF

Royal Thaliwala
3.7
North Indian, Chinese

₹200 for one

23 min

Restaurant Card
₹100 OFF

Cafe Aroma White
3.8
Street Food, Pizza, Cafe, Coffee, Sandwich, Fast Food, Desserts

₹400 for one

30 min

Restaurant Card
₹100 OFF

Hungry Den Restaurant
4.0
Sandwich, Burger, Fast Food, Street Food, Momos, Shake

₹150 for one

41 min

Restaurant Card
₹100 OFF

Jain Shree Sweets
3.9
Mithai, North Indian, Street Food

₹100 for one

20 min

Restaurant Card
₹60 OFF

Bansuriwala
3.6
North Indian, Chinese, Fast Food

₹150 for one

29 min

Restaurant Card
₹60 OFF

Bombay Chinese Family Restaurant
4.2
Chinese, Sichuan, Momos, Pasta, Street Food

₹150 for one

25 min

Restaurant Card
₹100 OFF

Hotel Apna Avenue
4.2
North Indian, South Indian, Chinese, Fast Food, Desserts, Beverages

₹400 for one

20 min

Restaurant Card
50% OFF

OVENLY By Khurana's - Since 1991
4.2
Bakery, Desserts, Sandwich, Pizza, Fast Food, Shake

₹200 for one

20 min

Restaurant Card
₹100 OFF

Raju Hotel
3.8
North Indian

₹100 for one

28 min

Restaurant Card
50% OFF

Veer Ji Malai Chaap Wale
4.1
North Indian, Biryani, Chinese, Burger, Rolls, Momos, Shake, Beverages

₹250 for one

34 min

Restaurant Card
50% OFF

Chaileela
4.2
Chinese, Tea, Beverages, North Indian, Sandwich, Pizza, Fast Food, Burger

₹150 for one

35 min

Restaurant Card
₹100 OFF

3 Mom's Kitchen
4.2
North Indian

₹100 for one

30 min

Restaurant Card
₹100 OFF

Dal Bati Surma
4.2
Rajasthani

₹250 for one

30 min

Restaurant Card
₹100 OFF

Sanwariya Falhari And Classic Sandwich
4.0
Fast Food, Sandwich, Street Food

₹100 for one

25 min

Restaurant Card
₹60 OFF

Shanu Sandwich And Shakes
4.0
Sandwich, Shake

₹100 for one

30 min

Restaurant Card
₹100 OFF

Ramesh South Indian
4.1
South Indian

₹150 for one

25 min

Restaurant Card
₹100 OFF

Jhansi Darbar
3.8
Biryani, North Indian, Street Food

₹100 for one

40 min

Restaurant Card
₹75 OFF

Upvaas
4.1
Desserts, North Indian, Street Food

₹100 for one

23 min

Restaurant Card
₹100 OFF

Lunchbox - Meals & Thalis
4.2
North Indian, Biryani, Mughlai

₹150 for one

30 min

Restaurant Card
₹100 OFF

Pizza 99
3.5
Burger, Pizza, Pasta

₹200 for one

30 min

Restaurant Card
₹60 OFF

Atithi Pure Veg Restaurant
3.6
North Indian, Chinese, Fast Food, Street Food, Sandwich, Shake

₹200 for one

34 min

Restaurant Card
₹60 OFF

Karnawat Pan Bhojan Prasadi Chat Chaupati
4.3
North Indian, Chinese, South Indian

₹150 for one

20 min

Restaurant Card
₹100 OFF

The Vada Pav House
4.1
Street Food, Beverages

₹40 for one

20 min

Restaurant Card
₹60 OFF

Chai Biskut Cafe
3.8
Street Food, Fast Food, Beverages

₹100 for one`;

const images = {
  'Pizza': 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
  'Burger': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  'North Indian': 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
  'South Indian': 'https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?auto=format&fit=crop&w=800&q=80',
  'Chinese': 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80',
  'Desserts': 'https://images.unsplash.com/photo-1551024506-0cb4a1c5d3ea?auto=format&fit=crop&w=800&q=80',
  'Bakery': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
  'Street Food': 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80',
  'Ice Cream': 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?auto=format&fit=crop&w=800&q=80',
  'Mithai': 'https://images.unsplash.com/photo-1605807646983-377bc5a76493?auto=format&fit=crop&w=800&q=80',
  'Biryani': 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
  'Sandwich': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80',
  'Rolls': 'https://images.unsplash.com/photo-1626804475297-41609ea0eb49?auto=format&fit=crop&w=800&q=80',
  'Tea': 'https://images.unsplash.com/photo-1576092762791-dd9e2220afa1?auto=format&fit=crop&w=800&q=80',
  'Coffee': 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?auto=format&fit=crop&w=800&q=80',
  'Healthy Food': 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80',
  'Fast Food': 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
  'Waffle': 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=800&q=80',
  'Momos': 'https://images.unsplash.com/photo-1626779872583-66f8e7529324?auto=format&fit=crop&w=800&q=80',
  'Sichuan': 'https://images.unsplash.com/photo-1564834724105-918b73d1b9e0?auto=format&fit=crop&w=800&q=80',
  'Italian': 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
  'Mexican': 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80',
  'Thai': 'https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=800&q=80',
  'Mughlai': 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80',
  'Seafood': 'https://images.unsplash.com/photo-1615141982883-c7da0e698800?auto=format&fit=crop&w=800&q=80',
  'Default': 'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=800&q=80'
};

function getImageForCuisines(cuisines) {
  for (const cuisine of cuisines) {
    if (images[cuisine.trim()]) {
      return images[cuisine.trim()];
    }
  }
  return images['Default'];
}

async function seedData() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Parse the raw data
    const lines = rawData.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const restaurants = [];
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].match(/^\d\.\d$/)) {
        // Found a rating, which means the line above is the restaurant name
        const rating = parseFloat(lines[i]);
        let name = lines[i - 1];
        
        const cuisines = lines[i + 1].split(',').map(c => c.trim());
        
        let costForTwo = 300; // default
        let j = i + 2;
        while (j < lines.length && !lines[j].includes('min') && !lines[j].match(/^\d\.\d$/)) {
          if (lines[j].includes('₹')) {
            const match = lines[j].match(/\d+/);
            if (match) {
              costForTwo = parseInt(match[0]) * 2; // "price for one" -> * 2
            }
          }
          j++;
        }
        
        let deliveryTime = 30; // default
        let searchJ = i + 2;
        while (searchJ < lines.length && !lines[searchJ].match(/^\d\.\d$/)) {
           if (lines[searchJ].includes('min')) {
             const match = lines[searchJ].match(/\d+/);
             if (match) {
               deliveryTime = parseInt(match[0]);
               break;
             }
           }
           searchJ++;
        }
        
        const bannerImage = getImageForCuisines(cuisines);

        restaurants.push({
          name,
          description: cuisines.join(' • '),
          bannerImage,
          cuisineTypes: cuisines,
          rating,
          reviewsCount: Math.floor(Math.random() * 500) + 50,
          deliveryTime,
          distance: parseFloat((Math.random() * 5 + 1).toFixed(1)),
          costForTwo,
          isActive: true,
          featured: Math.random() > 0.8
        });
      }
    }

    console.log(`Parsed ${restaurants.length} restaurants.`);
    
    // Insert without deleting old ones
    await Restaurant.insertMany(restaurants);
    console.log('Successfully seeded database!');
    
    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedData();
