const mongoose = require('mongoose');
const customerSchema = new mongoose.Schema({
  customerId: { type: String, unique: true, required: true },
  // Olist quirk: customerId is per-order, customerUniqueId identifies the real person
  customerUniqueId: { type: String, index: true },
  city: String,
  state: { type: String, index: true },
  zip: String,
});
module.exports = mongoose.model('Customer', customerSchema);
