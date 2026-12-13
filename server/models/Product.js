const mongoose = require('mongoose');
const productSchema = new mongoose.Schema({
  productId: { type: String, unique: true, required: true },
  category: { type: String, index: true },
  weightG: Number,
  photosQty: Number,
  price: Number, // optional list price for products you add manually
}, { timestamps: true });
module.exports = mongoose.model('Product', productSchema);
