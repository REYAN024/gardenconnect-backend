// models/Product.js

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [80, 'Product name too long'],
    },
    category: {
      type: String,
      enum: ['Vegetable', 'Fruit', 'Herb', 'Other'],
      required: [true, 'Category is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [1, 'Price must be at least ₹1'],
    },
    unit: {
      type: String,
      enum: ['kg', 'bunch', 'piece', '100g', 'litre', 'dozen'],
      default: 'kg',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [400, 'Description too long'],
    },
    emoji: { type: String, default: '🌿' },
    image: {
      url:       { type: String, default: '' },
      publicId:  { type: String, default: '' },
    },
    gardenerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    gardenerName: { type: String }, // denormalised for fast reads
    // Geolocation of the gardener at time of listing
    latitude:  { type: Number, required: true },
    longitude: { type: Number, required: true },
    address:   { type: String },

    isAvailable: { type: Boolean, default: true },

    // Ratings (updated whenever a review is added)
    averageRating: { type: Number, default: 0 },
    reviewCount:   { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ── Index for geospatial queries ──────────────────────
productSchema.index({ latitude: 1, longitude: 1 });
productSchema.index({ category: 1 });
productSchema.index({ gardenerId: 1 });
productSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
