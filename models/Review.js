// models/Review.js

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    reviewerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewerName: { type: String },
    gardenerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    rating:       { type: Number, required: true, min: 1, max: 5 },
    comment:      { type: String, trim: true, maxlength: 600 },
  },
  { timestamps: true }
);

// One review per customer per gardener per order
reviewSchema.index({ reviewerId: 1, gardenerId: 1, orderId: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
