const router = require('express').Router();
const Seller = require('../models/Seller');
const Order = require('../models/Order');
const { escapeRegex, paginate, pageResponse, wrap } = require('../utils/helpers');

// GET /api/sellers?q=&state=&page=&limit=
router.get('/', wrap(async (req, res) => {
  const p = paginate(req.query);
  const filter = {};
  if (req.query.state) filter.state = req.query.state.toUpperCase();
  if (req.query.q) {
    const rx = new RegExp('^' + escapeRegex(req.query.q), 'i');
    filter.$or = [{ sellerId: rx }, { city: rx }];
  }
  const [data, total] = await Promise.all([
    Seller.find(filter).skip(p.skip).limit(p.limit).lean(),
    Seller.countDocuments(filter),
  ]);
  res.json(pageResponse(data, total, p));
}));

// GET /api/sellers/:id -> profile + performance stats + monthly revenue
router.get('/:id', wrap(async (req, res) => {
  const seller = await Seller.findOne({ sellerId: req.params.id }).lean();
  if (!seller) return res.status(404).json({ error: 'Seller not found' });

  const base = [
    { $match: { 'items.sellerId': req.params.id, status: { $nin: ['canceled', 'unavailable'] } } },
    { $unwind: '$items' },
    { $match: { 'items.sellerId': req.params.id } },
  ];

  const [stats, monthly, categories] = await Promise.all([
    Order.aggregate([
      ...base,
      { $group: {
          _id: null,
          revenue: { $sum: '$items.price' },
          itemsSold: { $sum: 1 },
          orders: { $addToSet: '$orderId' },
          avgScore: { $avg: '$review.score' },
      } },
      { $project: { _id: 0, revenue: 1, itemsSold: 1, avgScore: 1, orderCount: { $size: '$orders' } } },
    ]),
    Order.aggregate([
      ...base,
      { $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$purchasedAt' } },
          revenue: { $sum: '$items.price' },
      } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      ...base,
      { $group: { _id: '$items.category', revenue: { $sum: '$items.price' } } },
      { $sort: { revenue: -1 } }, { $limit: 5 },
    ]),
  ]);

  res.json({ seller, stats: stats[0] || {}, monthlyRevenue: monthly, topCategories: categories });
}));

module.exports = router;
