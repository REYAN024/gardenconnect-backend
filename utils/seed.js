// utils/seed.js
// Run: node utils/seed.js
// Seeds admin account + demo users + sample products

require('dotenv').config({ path: '../.env' });
require('dotenv').config(); // try local too
const mongoose = require('mongoose');
const User     = require('../models/User');
const Product  = require('../models/Product');

const connectDB = require('../config/db');

// Bhayandar area coordinates
const BHAYANDAR = { lat: 19.3024, lng: 72.8503 };

const seed = async () => {
  await connectDB();
  console.log('🌱 Seeding database...\n');

  // Clean slate
  await User.deleteMany({});
  await Product.deleteMany({});

  // ── Users ─────────────────────────────────────────
  const admin = await User.create({
    name:      process.env.ADMIN_NAME     || 'Admin User',
    email:     process.env.ADMIN_EMAIL    || 'admin@gardenconnect.com',
    password:  process.env.ADMIN_PASSWORD || 'Admin@123',
    role:      'admin',
    avatar:    '🛡️',
    address:   'Bhayandar, Maharashtra',
    latitude:  BHAYANDAR.lat,
    longitude: BHAYANDAR.lng,
  });

  const gardener1 = await User.create({
    name: 'Rajesh Kumar', email: 'gardener@demo.com', password: 'demo123',
    role: 'gardener', avatar: '👨‍🌾',
    address: 'Sector 7, Bhayandar West', phone: '9876543210',
    latitude: 19.3015, longitude: 72.8491,
    bio: 'Growing vegetables for 8 years. Specialise in tomatoes and leafy greens.',
  });

  const gardener2 = await User.create({
    name: 'Meena Patel', email: 'meena@demo.com', password: 'demo123',
    role: 'gardener', avatar: '👩‍🌾',
    address: 'MHB Colony, Bhayandar East', phone: '9876543211',
    latitude: 19.3045, longitude: 72.8521,
    bio: 'Home garden enthusiast. 100% organic and pesticide-free produce.',
  });

  const gardener3 = await User.create({
    name: 'Suresh Naidu', email: 'suresh@demo.com', password: 'demo123',
    role: 'gardener', avatar: '🧑‍🌾',
    address: 'Golden Nest, Bhayandar West',
    latitude: 19.2998, longitude: 72.8477,
    bio: 'Mango and fruit specialist. 15-year-old Alphonso trees.',
  });

  const customer = await User.create({
    name: 'Priya Sharma', email: 'customer@demo.com', password: 'demo123',
    role: 'customer', avatar: '👤',
    address: 'Navghar, Bhayandar East',
    latitude: 19.3060, longitude: 72.8540,
  });

  console.log('✅ Users seeded');

  // ── Products ──────────────────────────────────────
  const products = [
    { name:'Cherry Tomatoes', category:'Vegetable', price:60,  unit:'kg',    quantity:3,  emoji:'🍅', description:'Sun-ripened this morning. Sweet and juicy!', gardenerId:gardener1._id, gardenerName:gardener1.name, latitude:gardener1.latitude, longitude:gardener1.longitude, address:gardener1.address, averageRating:4.8, reviewCount:24 },
    { name:'Fresh Spinach',   category:'Vegetable', price:30,  unit:'bunch', quantity:8,  emoji:'🥬', description:'Organic, no pesticides. Harvested daily.',    gardenerId:gardener2._id, gardenerName:gardener2.name, latitude:gardener2.latitude, longitude:gardener2.longitude, address:gardener2.address, averageRating:4.9, reviewCount:31 },
    { name:'Alphonso Mangoes',category:'Fruit',     price:120, unit:'kg',    quantity:5,  emoji:'🥭', description:'Original Devgad Alphonso. Pure gold.',        gardenerId:gardener3._id, gardenerName:gardener3.name, latitude:gardener3.latitude, longitude:gardener3.longitude, address:gardener3.address, averageRating:5.0, reviewCount:18 },
    { name:'Coriander Leaves',category:'Herb',      price:15,  unit:'bunch', quantity:12, emoji:'🌿', description:'Fragrant and fresh. Perfect for cooking.',    gardenerId:gardener1._id, gardenerName:gardener1.name, latitude:gardener1.latitude, longitude:gardener1.longitude, address:gardener1.address, averageRating:4.7, reviewCount:42 },
    { name:'Brinjal',         category:'Vegetable', price:40,  unit:'kg',    quantity:4,  emoji:'🍆', description:'Tender baby brinjals, garden-fresh.',         gardenerId:gardener2._id, gardenerName:gardener2.name, latitude:gardener2.latitude, longitude:gardener2.longitude, address:gardener2.address, averageRating:4.6, reviewCount:15 },
    { name:'Green Chillies',  category:'Herb',      price:20,  unit:'100g',  quantity:10, emoji:'🌶️', description:'Medium spicy. Fresh from the garden.',        gardenerId:gardener2._id, gardenerName:gardener2.name, latitude:gardener2.latitude, longitude:gardener2.longitude, address:gardener2.address, averageRating:4.8, reviewCount:29 },
    { name:'Guava',           category:'Fruit',     price:50,  unit:'kg',    quantity:6,  emoji:'🍈', description:'Sweet pink guavas, just harvested.',          gardenerId:gardener3._id, gardenerName:gardener3.name, latitude:gardener3.latitude, longitude:gardener3.longitude, address:gardener3.address, averageRating:4.7, reviewCount:11 },
    { name:'Curry Leaves',    category:'Herb',      price:10,  unit:'bunch', quantity:20, emoji:'🍃', description:'Aromatic curry leaves from a mature tree.',   gardenerId:gardener2._id, gardenerName:gardener2.name, latitude:gardener2.latitude, longitude:gardener2.longitude, address:gardener2.address, averageRating:4.9, reviewCount:38 },
  ];

  await Product.insertMany(products);
  console.log('✅ Products seeded');

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎉 Seed complete! Demo credentials:');
  console.log('   Admin    → admin@gardenconnect.com  / Admin@123');
  console.log('   Gardener → gardener@demo.com        / demo123');
  console.log('   Customer → customer@demo.com        / demo123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  mongoose.disconnect();
};

seed().catch((err) => { console.error(err); process.exit(1); });
