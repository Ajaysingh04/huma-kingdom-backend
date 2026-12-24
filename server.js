import express from 'express';
import dns from 'dns';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // dns.setServers may be unavailable in some runtimes; safe to ignore.
}

import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import dotenv from 'dotenv';
import path from 'path';

import connectDB from './config/db.js';
import configurePassport from './config/passport.js';
import socketHandler from './utilities/socketHandler.js';

import authRoutes from './routes/authRoutes.js';
import restaurantRoutes from './routes/restaurantRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import advancedRoutes from './routes/advancedRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import userRoutes from './routes/userRoutes.js';
import withdrawalRoutes from './routes/withdrawalRoutes.js';
import partnerRoutes from './routes/partnerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

import languageMiddleware from './middleware/languageMiddleware.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB database
connectDB();

// Configure Passport for OAuth
configurePassport();

const app = express();
const server = http.createServer(app);

// Setup Socket.io for Realtime Tracking & Group Carts
const normalizeOrigin = (value) => {
  if (!value) return '';
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const clientUrl = normalizeOrigin(process.env.CLIENT_URL) || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: [clientUrl, 'http://localhost:5173', 'http://localhost:3000'].filter(Boolean),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Bind io to global variable for controller access
global.io = io;
socketHandler(io);

// Core Middlewares
const allowedOrigins = [
  clientUrl,
  'http://localhost:5173',
  'http://localhost:3000',
  'https://localhost',
  'capacitor://localhost',
  'http://localhost'
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile native apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    const cleanOrigin = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(cleanOrigin) || cleanOrigin.endsWith('.vercel.app')) {
      return callback(null, true);
    }
    // Deny by CORS (do not throw a 500 error)
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());
app.use(passport.initialize());

// Ensure MongoDB connection in serverless execution environments
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Serverless DB connection check failed:', err);
    return res.status(500).json({ message: 'Database connection failed. Please try again shortly.' });
  }
});

// Global language parser middleware (routes also set it; kept here as a safe default)
app.use(languageMiddleware);

// Serve static uploads (local dev / non-serverless). In serverless, uploads are stored in os.tmpdir().
app.use('/uploads', express.static(path.resolve('./uploads')));

// Active API Routes
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/advanced', advancedRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/user', userRoutes); // Alias for singular /api/user/* calls (mounted once is enough, but kept for compat)
app.use('/api/withdrawals', withdrawalRoutes);
app.use('/api/partner', partnerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Base Health Check Route
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    platform: 'Huma Kingdom Multi-Vendor Platform Backend API',
    version: '2.0.0',
    timestamp: new Date().toISOString()
  });
});

// Catch NotFound & Error Handlers
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`🚀 Huma Kingdom Backend Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

export { server };
export default app;
