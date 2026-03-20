// routes/adminRoutes.js
const express = require('express');
const router  = express.Router();
const { getStats, getUsers, toggleUserSuspend, getAdminOrders, adminDeleteProduct } = require('../controllers/adminController');
const { protect, authorise } = require('../middleware/authMiddleware');

router.use(protect, authorise('admin')); // all admin routes are protected

router.get ('/stats',              getStats);
router.get ('/users',              getUsers);
router.put ('/users/:id/suspend',  toggleUserSuspend);
router.get ('/orders',             getAdminOrders);
router.delete('/products/:id',     adminDeleteProduct);

module.exports = router;
