// ═══════════════════════════════════════════════════════
//  GardenConnect – server.js
//  Entry point: Express + Socket.io + MongoDB
// ═══════════════════════════════════════════════════════

require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { initSocket } = require('./socket/socketHandler');

// ── Routes ──────────────────────────────────────────
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

// ── App setup ────────────────────────────────────────
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST'],
  },
});

// Make io available in route handlers via req.io
app.set('io', io);
initSocket(io);

// ── Connect Database ──────────────────────────────────
connectDB();

// ── Global Middleware ─────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global rate limiter: 200 req / 15 min per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// Tighter limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many login attempts. Please wait 15 minutes.' },
});

// ── Routes ────────────────────────────────────────────
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);

// ── Health Check ──────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'GardenConnect API is running 🌱', timestamp: new Date() });
});

// ── 404 Handler ───────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global Error Handler ──────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.stack);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ── Start ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🌱 GardenConnect API running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 Health: http://localhost:${PORT}/api/health\n`);
});

module.exports = { app, io };
const bcrypt = require("bcrypt");
const User = require("./models/User");

async function fixAdmin() {
  try {
    const hashedPassword = await bcrypt.hash("demo123", 10);

    let admin = await User.findOne({
      email: "admin@demo.com"
    });

    if (!admin) {
      await User.create({
        name: "Admin",
        email: "admin@demo.com",
        password: hashedPassword,
        role: "admin",
        isActive: true
      });

      console.log("✅ Admin created");
    } else {
      admin.password = hashedPassword;
      admin.role = "admin";
      admin.isActive = true;

      await admin.save();

      console.log("✅ Admin password reset");
    }

  } catch (err) {
    console.log("Admin fix error:", err);
  }
}

fixAdmin();
const bcrypt = require("bcrypt");
const User = require("./models/User");

async function resetAdminPassword() {
  try {
    const hashedPassword = await bcrypt.hash("demo123", 10);

    const admin = await User.findOne({
      email: "admin@gardenconnect.com"
    });

    if (admin) {
      admin.password = hashedPassword;
      await admin.save();

      console.log("Admin password reset to demo123");
    } else {
      console.log("Admin not found");
    }

  } catch (err) {
    console.log(err);
  }
}

resetAdminPassword();