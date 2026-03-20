// controllers/reviewController.js

const Review  = require('../models/Review');
const User    = require('../models/User');
const Product = require('../models/Product');
const Order   = require('../models/Order');

// ── POST /api/reviews ─────────────────────────────────
const addReview = async (req, res, next) => {
  try {
    const { gardenerId, productId, orderId, rating, comment } = req.body;

    if (!gardenerId || !rating) {
      return res.status(400).json({ success: false, message: 'gardenerId and rating are required' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    const review = await Review.create({
      reviewerId:   req.user.id,
      reviewerName: req.user.name,
      gardenerId,
      productId,
      orderId,
      rating,
      comment,
    });

    // Recompute gardener average rating
    const agg = await Review.aggregate([
      { $match: { gardenerId: review.gardenerId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (agg.length) {
      await User.findByIdAndUpdate(gardenerId, {
        averageRating: parseFloat(agg[0].avg.toFixed(1)),
        ratingCount:   agg[0].count,
      });
    }

    // Recompute product rating if provided
    if (productId) {
      const pAgg = await Review.aggregate([
        { $match: { productId: review.productId } },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (pAgg.length) {
        await Product.findByIdAndUpdate(productId, {
          averageRating: parseFloat(pAgg[0].avg.toFixed(1)),
          reviewCount:   pAgg[0].count,
        });
      }
    }

    res.status(201).json({ success: true, message: 'Review submitted. Thank you!', review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this order' });
    }
    next(error);
  }
};

// ── GET /api/reviews/gardener/:id ────────────────────
const getGardenerReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ gardenerId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/reviews/product/:id ─────────────────────
const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ productId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};

module.exports = { addReview, getGardenerReviews, getProductReviews };
