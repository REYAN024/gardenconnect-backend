// controllers/orderController.js

const Order   = require('../models/Order');
const Product = require('../models/Product');
const Cart    = require('../models/Cart');

// ── POST /api/orders ──────────────────────────────────
const placeOrder = async (req, res, next) => {
  try {
    const { items, fulfillmentType, deliveryAddress, paymentMethod } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress?.trim()) {
      return res.status(400).json({ success: false, message: 'Delivery address is required' });
    }

    // Validate items and compute totals
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });
      }
      if (!product.isAvailable || product.quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient quantity for: ${product.name}`,
        });
      }

      const subtotal = product.price * item.quantity;
      totalAmount += subtotal;

      orderItems.push({
        productId:    product._id,
        productName:  product.name,
        emoji:        product.emoji,
        gardenerId:   product.gardenerId,
        gardenerName: product.gardenerName,
        price:        product.price,
        unit:         product.unit,
        quantity:     item.quantity,
        subtotal,
      });

      // Deduct stock
      product.quantity -= item.quantity;
      if (product.quantity === 0) product.isAvailable = false;
      await product.save();
    }

    const order = await Order.create({
      userId:          req.user.id,
      customerName:    req.user.name,
      items:           orderItems,
      totalAmount,
      fulfillmentType: fulfillmentType || 'pickup',
      deliveryAddress: deliveryAddress || '',
      paymentMethod:   paymentMethod || 'cash',
      paymentStatus:   paymentMethod === 'cash' ? 'pending' : 'pending',
    });

    // Clear cart after order
    await Cart.findOneAndUpdate({ userId: req.user.id }, { items: [] });

    // Real-time: notify gardeners and admin
    const io = req.app.get('io');
    if (io) {
      io.to('admin-room').emit('new-order', {
        orderId:      order.orderId,
        customerName: order.customerName,
        totalAmount:  order.totalAmount,
        createdAt:    order.createdAt,
      });

      // Notify each gardener whose product was ordered
      const gardenerIds = [...new Set(orderItems.map((i) => i.gardenerId.toString()))];
      gardenerIds.forEach((gId) => {
        io.to(`gardener-${gId}`).emit('order-received', {
          orderId:      order.orderId,
          customerName: order.customerName,
          items:        orderItems.filter((i) => i.gardenerId.toString() === gId),
          totalAmount,
        });
      });
    }

    res.status(201).json({
      success: true,
      message: '🎉 Order placed! Gardener has been notified.',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/orders  (customer sees own, gardener sees their orders) ──
const getOrders = async (req, res, next) => {
  try {
    let orders;

    if (req.user.role === 'customer') {
      orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
    } else if (req.user.role === 'gardener') {
      orders = await Order.find({ 'items.gardenerId': req.user.id }).sort({ createdAt: -1 });
    } else {
      // admin
      orders = await Order.find().sort({ createdAt: -1 }).limit(100);
    }

    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/orders/:id ───────────────────────────────
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // Customer can only see own orders
    if (req.user.role === 'customer' && order.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorised' });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/orders/:id  (update status) ──────────────
const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, paymentStatus } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // Only gardener/admin can update status
    if (req.user.role === 'gardener') {
      const ownsOrder = order.items.some((i) => i.gardenerId.toString() === req.user.id);
      if (!ownsOrder) return res.status(403).json({ success: false, message: 'Not authorised' });
    }

    if (orderStatus) order.orderStatus   = orderStatus;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    await order.save();

    // Real-time: notify customer
    const io = req.app.get('io');
    if (io) {
      io.to(`customer-${order.userId}`).emit('order-status-updated', {
        orderId:     order._id,
        orderStatus: order.orderStatus,
      });
    }

    res.json({ success: true, message: 'Order status updated', order });
  } catch (error) {
    next(error);
  }
};

module.exports = { placeOrder, getOrders, getOrderById, updateOrderStatus };
