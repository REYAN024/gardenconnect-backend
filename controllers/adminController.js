// controllers/adminController.js

const User    = require('../models/User');
const Product = require('../models/Product');
const Order   = require('../models/Order');
const Review  = require('../models/Review');

// ── GET /api/admin/stats ──────────────────────────────
const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalGardeners,
      totalCustomers,
      totalProducts,
      totalOrders,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'gardener' }),
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments({ isAvailable: true }),
      Order.countDocuments(),
      Order.find().sort({ createdAt: -1 }).limit(5).select('orderId customerName totalAmount orderStatus createdAt'),
    ]);

    // Revenue
    const revenueAgg = await Order.aggregate([
      { $match: { orderStatus: { $in: ['completed', 'ready'] } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);
    const totalRevenue = revenueAgg[0]?.total || 0;

    // Orders today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ordersToday = await Order.countDocuments({ createdAt: { $gte: today } });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalGardeners,
        totalCustomers,
        totalProducts,
        totalOrders,
        totalRevenue,
        ordersToday,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/admin/users ──────────────────────────────
const getUsers = async (req, res, next) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({ success: true, total, page: parseInt(page), users });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/admin/users/:id/suspend ─────────────────
const toggleUserSuspend = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot suspend admin' });

    user.isActive = !user.isActive;
    await user.save();

    const io = req.app.get('io');
    if (io) {
      io.to('admin-room').emit('user-suspended', { userId: user._id, isActive: user.isActive });
    }

    res.json({
      success: true,
      message: `User ${user.isActive ? 'reactivated' : 'suspended'} successfully`,
      isActive: user.isActive,
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/admin/orders ────────────────────────────
const getAdminOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.orderStatus = status;

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

    res.json({ success: true, total, orders });
  } catch (error) {
    next(error);
  }
};

// ── DELETE /api/admin/products/:id ───────────────────
const adminDeleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, message: 'Product deleted by admin' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStats, getUsers, toggleUserSuspend, getAdminOrders, adminDeleteProduct };
