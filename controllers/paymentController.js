// controllers/paymentController.js
// Razorpay integration for online payments

const Razorpay = require('razorpay');
const crypto   = require('crypto');
const Order    = require('../models/Order');

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ── POST /api/payments/create-order ──────────────────
// Creates a Razorpay order for a given GardenConnect order
const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorised' });
    }

    const options = {
      amount:   order.totalAmount * 100, // paise
      currency: 'INR',
      receipt:  order.orderId,
      notes: {
        gardenconnect_order_id: order._id.toString(),
        customer_name:          order.customerName,
      },
    };

    const rzpOrder = await razorpay.orders.create(options);

    // Save Razorpay order id on our order doc
    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    res.json({
      success: true,
      razorpayOrderId: rzpOrder.id,
      amount:          rzpOrder.amount,
      currency:        rzpOrder.currency,
      key:             process.env.RAZORPAY_KEY_ID,
      customerName:    req.user.name,
      customerEmail:   req.user.email,
    });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/payments/verify ─────────────────────────
// Called after payment success on frontend – verifies signature
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

    // Signature verification
    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed – invalid signature' });
    }

    // Mark order as paid
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.paymentStatus    = 'paid';
    order.orderStatus      = 'confirmed';
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();

    // Real-time confirmation
    const io = req.app.get('io');
    if (io) {
      io.to(`customer-${order.userId}`).emit('payment-success', { orderId: order._id });
      io.to('admin-room').emit('payment-received', {
        orderId:    order.orderId,
        amount:     order.totalAmount,
        customerId: order.userId,
      });
    }

    res.json({ success: true, message: 'Payment verified and order confirmed!', order });
  } catch (error) {
    next(error);
  }
};

module.exports = { createRazorpayOrder, verifyPayment };
