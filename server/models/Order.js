const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: { type: String, unique: true, required: true },
  customerId: { type: String, index: true },
  status: { type: String, index: true },
  purchasedAt: { type: Date, index: true },
  approvedAt: Date,
  deliveredAt: Date,
  estimatedDelivery: Date,
  items: [{
    _id: false,
    productId: String,
    sellerId: String,
    category: String,        // denormalised from Product for fast analytics
    price: Number,
    freight: Number,
  }],
  payments: [{
    _id: false,
    type: { type: String },  // credit_card, boleto, voucher, debit_card
    installments: Number,
    value: Number,
  }],
  totalValue: { type: Number, default: 0 },
  review: {
    score: Number,
    title: String,
    comment: String,
    createdAt: Date,
  },
});

orderSchema.index({ 'items.sellerId': 1 });
orderSchema.index({ 'items.productId': 1 });
orderSchema.index({ 'review.score': 1 });

module.exports = mongoose.model('Order', orderSchema);
