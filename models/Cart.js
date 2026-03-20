// models/Cart.js

const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  productId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String },
  emoji:       { type: String },
  price:       { type: Number },
  unit:        { type: String },
  quantity:    { type: Number, required: true, min: 1 },
  gardenerId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  gardenerName:{ type: String },
});

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // one cart per user
    },
    items: [cartItemSchema],
  },
  { timestamps: true }
);

cartSchema.virtual('total').get(function () {
  return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
});

module.exports = mongoose.model('Cart', cartSchema);
