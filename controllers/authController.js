// controllers/authController.js

const User          = require('../models/User');
const generateToken = require('../utils/generateToken');
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ── POST /api/auth/register ───────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, address, latitude, longitude } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }

    // Prevent admin self-registration
    if (role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be created via this endpoint' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'customer',
      phone,
      address,
      latitude:  latitude  || null,
      longitude: longitude || null,
      avatar:    role === 'gardener' ? '👨‍🌾' : '👤',
    });

    const token = generateToken(user._id);

    // Emit new user event for admin dashboard
    const io = req.app.get('io');
    if (io) {
      io.to('admin-room').emit('new-user', {
        id:        user._id,
        name:      user.name,
        role:      user.role,
        createdAt: user.createdAt,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id:        user._id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        avatar:    user.avatar,
        address:   user.address,
        latitude:  user.latitude,
        longitude: user.longitude,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/auth/login ──────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    // +password because it is select:false in schema
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: {
        id:        user._id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        avatar:    user.avatar,
        address:   user.address,
        latitude:  user.latitude,
        longitude: user.longitude,
        phone:     user.phone,
        bio:       user.bio,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/auth/profile ─────────────────────────────
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({
      success: true,
      user: {
        id:            user._id,
        name:          user.name,
        email:         user.email,
        role:          user.role,
        phone:         user.phone,
        address:       user.address,
        latitude:      user.latitude,
        longitude:     user.longitude,
        avatar:        user.avatar,
        bio:           user.bio,
        averageRating: user.averageRating,
        ratingCount:   user.ratingCount,
        totalSales:    user.totalSales,
        createdAt:     user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/auth/profile ─────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address, latitude, longitude, bio, avatar } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, address, latitude, longitude, bio, avatar },
      { new: true, runValidators: true }
    );

    res.json({ success: true, message: 'Profile updated', user });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/auth/google ──────────────────────────────
const googleAuth = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Token is required' });

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { name, email, picture } = ticket.getPayload();

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create new user if they don't exist
      const randomPassword = Math.random().toString(36).slice(-10) + Math.random().toString(36).slice(-10);
      user = await User.create({
        name,
        email,
        password: randomPassword,
        role: 'customer',
        avatar: '👤', // or picture could be used
        isActive: true
      });

      const io = req.app.get('io');
      if (io) {
        io.to('admin-room').emit('new-user', {
          id:        user._id,
          name:      user.name,
          role:      user.role,
          createdAt: user.createdAt,
        });
      }
    } else if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended' });
    }

    const jwtToken = generateToken(user._id);

    res.json({
      success: true,
      message: `Welcome, ${user.name}!`,
      token: jwtToken,
      user: {
        id:        user._id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        avatar:    user.avatar,
        address:   user.address,
        latitude:  user.latitude,
        longitude: user.longitude,
        phone:     user.phone,
        bio:       user.bio,
      },
    });
  } catch (error) {
    if (error.message && error.message.includes('Token used too late')) {
         return res.status(401).json({ success: false, message: 'Google Token expired' });
    }
    console.error("Google Auth Error:", error);
    res.status(401).json({ success: false, message: 'Invalid Google Token' });
  }
};

module.exports = { register, login, getProfile, updateProfile, googleAuth };
