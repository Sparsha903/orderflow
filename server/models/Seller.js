const mongoose = require('mongoose');
const sellerSchema = new mongoose.Schema({
  sellerId: { type: String, unique: true, required: true },
  city: String,
  state: { type: String, index: true },
});
module.exports = mongoose.model('Seller', sellerSchema);
