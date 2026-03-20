// models/User.js

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned in queries by default
    },
    role: {
      type: String,
      enum: ['customer', 'gardener', 'admin'],
      default: 'customer',
    },
    phone: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian mobile number'],
    },
    address: { type: String, trim: true },
    latitude:  { type: Number, default: null },
    longitude: { type: Number, default: null },
    avatar:    { type: String, default: '' }, // emoji or URL
    isActive:  { type: Boolean, default: true },
    // Gardener-specific
    bio:          { type: String, maxlength: 400 },
    totalSales:   { type: Number, default: 0 },
    averageRating:{ type: Number, default: 0 },
    ratingCount:  { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ── Pre-save: hash password ───────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Instance method: compare password ────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Virtual: fullAddress ──────────────────────────────
userSchema.virtual('location').get(function () {
  if (this.latitude && this.longitude)
    return { type: 'Point', coordinates: [this.longitude, this.latitude] };
  return null;
});

module.exports = mongoose.model('User', userSchema);
