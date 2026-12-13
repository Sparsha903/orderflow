const router = require('express').Router();
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const { escapeRegex, paginate, pageResponse, dateMatch, wrap } = require('../utils/helpers');

const STATUSES = ['created', 'approved', 'invoiced', 'processing', 'shipped', 'delivered', 'unavailable', 'canceled'];

// GET /api/orders?status=&from=&to=&q=&sellerId=&minValue=&maxValue=&sort=&page=&limit=
router.get('/', wrap(async (req, res) => {
  const p = paginate(req.query);
  const filter = { ...dateMatch(req.query) };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.sellerId) filter['items.sellerId'] = req.query.sellerId;
  if (req.query.customerId) filter.customerId = req.query.customerId;
  if (req.query.q) filter.orderId = new RegExp('^' + escapeRegex(req.query.q), 'i');
  if (req.query.minValue || req.query.maxValue) {
    filter.totalValue = {};
    if (req.query.minValue) filter.totalValue.$gte = Number(req.query.minValue);
    if (req.query.maxValue) filter.totalValue.$lte = Number(req.query.maxValue);
  }

  const sortable = { purchasedAt: 'purchasedAt', totalValue: 'totalValue' };
  const sortField = sortable[req.query.sort] || 'purchasedAt';
  const sortDir = req.query.dir === 'asc' ? 1 : -1;

  const [raw, total] = await Promise.all([
    Order.find(filter)
      .select('orderId customerId status purchasedAt deliveredAt totalValue review.score items.category')
      .sort({ [sortField]: sortDir })
      .skip(p.skip).limit(p.limit).lean(),
    Order.countDocuments(filter),
  ]);
  const customerIds = [...new Set(raw.map((o) => o.customerId).filter(Boolean))];
  const customers = await Customer.find({ customerId: { $in: customerIds } })
    .select('customerId city state')
    .lean();
  const custMap = Object.fromEntries(customers.map((c) => [c.customerId, c]));
  const data = raw.map(({ items, ...o }) => {
    const c = custMap[o.customerId];
    return {
      ...o,
      itemCount: items?.length || 0,
      mainCategory: items?.[0]?.category || null,
      customerCity: c?.city || null,
      customerState: c?.state || null,
    };
  });
  res.json(pageResponse(data, total, p));
}));

router.get('/:id', wrap(async (req, res) => {
  const order = await Order.findOne({ orderId: req.params.id }).lean();
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
}));

// PATCH /api/orders/:id/status  { "status": "shipped" }
router.patch('/:id/status', wrap(async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }
  const order = await Order.findOne({ orderId: req.params.id });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  order.status = status;
  if (status === 'delivered' && !order.deliveredAt) order.deliveredAt = new Date();
  if (status === 'approved' && !order.approvedAt) order.approvedAt = new Date();
  await order.save();
  res.json(order);
}));

module.exports = router;
