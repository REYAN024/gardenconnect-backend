// models/Order.js

const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName:  { type: String, required: true },
  emoji:        { type: String, default: '🌿' },
  gardenerId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  gardenerName: { type: String },
  price:        { type: Number, required: true },
  unit:         { type: String },
  quantity:     { type: Number, required: true, min: 1 },
  subtotal:     { type: Number, required: true },
});

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      default: () => 'ORD-' + Math.floor(1000 + Math.random() * 9000),
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customerName: { type: String },

    items: [orderItemSchema],

    totalAmount: { type: Number, required: true },

    fulfillmentType: {
      type: String,
      enum: ['pickup', 'delivery'],
      default: 'pickup',
    },
    deliveryAddress: { type: String, default: '' },

    orderStatus: {
      type: String,
      enum: ['confirmed', 'processing', 'ready', 'completed', 'cancelled'],
      default: 'confirmed',
    },

    paymentMethod: {
      type: String,
      enum: ['cash', 'online'],
      default: 'cash',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    razorpayOrderId:   { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1 });
orderSchema.index({ 'items.gardenerId': 1 });
orderSchema.index({ orderStatus: 1 });

module.exports = mongoose.model('Order', orderSchema);
