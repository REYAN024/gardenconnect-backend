// routes/reviewRoutes.js
const express = require('express');
const router  = express.Router();
const { addReview, getGardenerReviews, getProductReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.post('/',                  protect, addReview);
router.get ('/gardener/:id',      getGardenerReviews);
router.get ('/product/:id',       getProductReviews);

module.exports = router;
