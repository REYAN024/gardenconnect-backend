// routes/orderRoutes.js
const express = require('express');
const router  = express.Router();
const { placeOrder, getOrders, getOrderById, updateOrderStatus } = require('../controllers/orderController');
const { protect, authorise } = require('../middleware/authMiddleware');

router.post('/',     protect, authorise('customer'), placeOrder);
router.get ('/',     protect, getOrders);
router.get ('/:id',  protect, getOrderById);
router.put ('/:id',  protect, authorise('gardener', 'admin'), updateOrderStatus);

module.exports = router;
