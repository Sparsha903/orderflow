const router = require('express').Router();
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const { dateMatch, wrap } = require('../utils/helpers');

const EXCLUDED = ['canceled', 'unavailable'];
const MS_PER_DAY = 86400000;

// Optional ?from=&to= filters apply to every endpoint.
const base = (req, extra = {}) => ({ ...dateMatch(req.query), ...extra });
const valid = (req) => base(req, { status: { $nin: EXCLUDED } });
const limitOf = (req, d = 10) => Math.min(parseInt(req.query.limit) || d, 50);

// KPI cards
router.get('/summary', wrap(async (req, res) => {
  const [agg, customers] = await Promise.all([
    Order.aggregate([
      { $match: base(req) },
      { $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $in: ['$status', EXCLUDED] }, 0, '$totalValue'] } },
          avgScore: { $avg: '$review.score' },
          delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          canceled: { $sum: { $cond: [{ $eq: ['$status', 'canceled'] }, 1, 0] } },
          avgDeliveryMs: { $avg: { $cond: [
            { $and: ['$deliveredAt', '$purchasedAt'] },
            { $subtract: ['$deliveredAt', '$purchasedAt'] }, null] } },
      } },
    ]),
    Customer.distinct('customerUniqueId').then((a) => a.length),
  ]);
  const s = agg[0] || {};
  res.json({
    totalOrders: s.totalOrders || 0,
    revenue: +(s.revenue || 0).toFixed(2),
    avgOrderValue: s.totalOrders ? +((s.revenue || 0) / s.totalOrders).toFixed(2) : 0,
    avgScore: s.avgScore ? +s.avgScore.toFixed(2) : null,
    avgDeliveryDays: s.avgDeliveryMs ? +(s.avgDeliveryMs / MS_PER_DAY).toFixed(1) : null,
    delivered: s.delivered || 0,
    canceled: s.canceled || 0,
    uniqueCustomers: customers,
  });
}));

// Line chart: orders + revenue per month
router.get('/monthly-orders', wrap(async (req, res) => {
  const data = await Order.aggregate([
    { $match: base(req, { purchasedAt: { $ne: null, ...(dateMatch(req.query).purchasedAt || {}) } }) },
    { $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$purchasedAt' } },
        orders: { $sum: 1 },
        revenue: { $sum: { $cond: [{ $in: ['$status', EXCLUDED] }, 0, '$totalValue'] } },
    } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, month: '$_id', orders: 1, revenue: { $round: ['$revenue', 2] } } },
  ]);
  res.json(data);
}));

// Pie / bar: order status breakdown
router.get('/status-breakdown', wrap(async (req, res) => {
  const data = await Order.aggregate([
    { $match: base(req) },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
  res.json(data);
}));

// Leaderboard: ?sort=revenue|orders|score&limit=10&minOrders=5
router.get('/top-sellers', wrap(async (req, res) => {
  const sortKey = { revenue: 'revenue', orders: 'orderCount', score: 'avgScore' }[req.query.sort] || 'revenue';
  const minOrders = parseInt(req.query.minOrders) || 1;
  const data = await Order.aggregate([
    { $match: valid(req) },
    { $unwind: '$items' },
    { $group: {
        _id: '$items.sellerId',
        revenue: { $sum: '$items.price' },
        orders: { $addToSet: '$orderId' },
        avgScore: { $avg: '$review.score' },
    } },
    { $addFields: { orderCount: { $size: '$orders' } } },
    { $match: { orderCount: { $gte: minOrders } } },
    { $sort: { [sortKey]: -1 } },
    { $limit: limitOf(req) },
    { $lookup: { from: 'sellers', localField: '_id', foreignField: 'sellerId', as: 'seller' } },
    { $unwind: { path: '$seller', preserveNullAndEmptyArrays: true } },
    { $project: {
        _id: 0, sellerId: '$_id', city: '$seller.city', state: '$seller.state',
        revenue: { $round: ['$revenue', 2] }, orderCount: 1,
        avgScore: { $round: ['$avgScore', 2] },
    } },
  ]);
  res.json(data);
}));

// Scatter plot: rating vs revenue for sellers with enough orders
router.get('/seller-performance', wrap(async (req, res) => {
  const minOrders = parseInt(req.query.minOrders) || 10;
  const data = await Order.aggregate([
    { $match: valid(req) },
    { $unwind: '$items' },
    { $group: {
        _id: '$items.sellerId',
        revenue: { $sum: '$items.price' },
        orders: { $addToSet: '$orderId' },
        avgScore: { $avg: '$review.score' },
    } },
    { $addFields: { orderCount: { $size: '$orders' } } },
    { $match: { orderCount: { $gte: minOrders }, avgScore: { $ne: null } } },
    { $lookup: { from: 'sellers', localField: '_id', foreignField: 'sellerId', as: 'seller' } },
    { $unwind: { path: '$seller', preserveNullAndEmptyArrays: true } },
    { $project: { _id: 0, sellerId: '$_id', city: '$seller.city', state: '$seller.state', orderCount: 1,
        revenue: { $round: ['$revenue', 2] }, avgScore: { $round: ['$avgScore', 2] } } },
  ]);
  res.json(data);
}));

// Bar chart: revenue by product category
router.get('/categories', wrap(async (req, res) => {
  const data = await Order.aggregate([
    { $match: valid(req) },
    { $unwind: '$items' },
    { $group: {
        _id: { $ifNull: ['$items.category', 'unknown'] },
        revenue: { $sum: '$items.price' },
        itemsSold: { $sum: 1 },
    } },
    { $sort: { revenue: -1 } },
    { $limit: limitOf(req) },
    { $project: { _id: 0, category: '$_id', itemsSold: 1, revenue: { $round: ['$revenue', 2] } } },
  ]);
  res.json(data);
}));

// Average delivery time per month + estimated-vs-actual (late delivery rate)
router.get('/delivery-time', wrap(async (req, res) => {
  const data = await Order.aggregate([
    { $match: base(req, { deliveredAt: { $ne: null }, purchasedAt: { $ne: null } }) },
    { $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$purchasedAt' } },
        avgDays: { $avg: { $divide: [{ $subtract: ['$deliveredAt', '$purchasedAt'] }, MS_PER_DAY] } },
        total: { $sum: 1 },
        late: { $sum: { $cond: [{ $gt: ['$deliveredAt', '$estimatedDelivery'] }, 1, 0] } },
    } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, month: '$_id', total: 1,
        avgDays: { $round: ['$avgDays', 1] },
        lateRate: { $round: [{ $multiply: [{ $divide: ['$late', '$total'] }, 100] }, 1] } } },
  ]);
  res.json(data);
}));

// Histogram of review scores 1-5
router.get('/review-distribution', wrap(async (req, res) => {
  const rows = await Order.aggregate([
    { $match: base(req, { 'review.score': { $ne: null } }) },
    { $group: { _id: '$review.score', count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  res.json([1, 2, 3, 4, 5].map((score) => ({ score, count: map[score] || 0 })));
}));

// Recent customer feedback: ?score=1&limit=10
router.get('/recent-reviews', wrap(async (req, res) => {
  const filter = base(req, { 'review.comment': { $nin: [null, ''] } });
  if (req.query.score) filter['review.score'] = Number(req.query.score);
  const data = await Order.find(filter)
    .select('orderId review items.sellerId')
    .sort({ 'review.createdAt': -1 })
    .limit(limitOf(req)).lean();
  res.json(data);
}));

// Payment method split
router.get('/payment-methods', wrap(async (req, res) => {
  const data = await Order.aggregate([
    { $match: base(req) },
    { $unwind: '$payments' },
    { $group: {
        _id: '$payments.type',
        count: { $sum: 1 },
        value: { $sum: '$payments.value' },
        avgInstallments: { $avg: '$payments.installments' },
    } },
    { $sort: { value: -1 } },
    { $project: { _id: 0, method: '$_id', count: 1,
        value: { $round: ['$value', 2] }, avgInstallments: { $round: ['$avgInstallments', 1] } } },
  ]);
  res.json(data);
}));

// Orders by customer state (map / bar)
router.get('/orders-by-state', wrap(async (req, res) => {
  const data = await Order.aggregate([
    { $match: base(req) },
    { $lookup: { from: 'customers', localField: 'customerId', foreignField: 'customerId', as: 'c' } },
    { $unwind: '$c' },
    { $group: { _id: '$c.state', orders: { $sum: 1 } } },
    { $sort: { orders: -1 } },
    { $project: { _id: 0, state: '$_id', orders: 1 } },
  ]);
  res.json(data);
}));

module.exports = router;
