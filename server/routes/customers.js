const router = require('express').Router();
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const { escapeRegex, paginate, pageResponse, wrap } = require('../utils/helpers');

// GET /api/customers?q=&state=&page=&limit=
router.get('/', wrap(async (req, res) => {
  const p = paginate(req.query);
  const filter = {};
  if (req.query.state) filter.state = req.query.state.toUpperCase();
  if (req.query.q) {
    const rx = new RegExp('^' + escapeRegex(req.query.q), 'i');
    filter.$or = [{ customerId: rx }, { customerUniqueId: rx }, { city: rx }];
  }
  const [data, total] = await Promise.all([
    Customer.find(filter).skip(p.skip).limit(p.limit).lean(),
    Customer.countDocuments(filter),
  ]);
  res.json(pageResponse(data, total, p));
}));

// GET /api/customers/:id  -> profile + full order history across all their customerIds
router.get('/:id', wrap(async (req, res) => {
  const customer = await Customer.findOne({ customerId: req.params.id }).lean();
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  const ids = (await Customer.find({ customerUniqueId: customer.customerUniqueId }).select('customerId').lean())
    .map((c) => c.customerId);
  const orders = await Order.find({ customerId: { $in: ids } })
    .select('orderId status purchasedAt totalValue review.score')
    .sort({ purchasedAt: -1 }).lean();

  const lifetimeValue = orders
    .filter((o) => !['canceled', 'unavailable'].includes(o.status))
    .reduce((s, o) => s + (o.totalValue || 0), 0);

  res.json({ customer, orderCount: orders.length, lifetimeValue: +lifetimeValue.toFixed(2), orders });
}));

module.exports = router;
