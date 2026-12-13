const router = require('express').Router();
const crypto = require('crypto');
const Product = require('../models/Product');
const { escapeRegex, paginate, pageResponse, wrap } = require('../utils/helpers');

// GET /api/products?q=&category=&page=&limit=
router.get('/', wrap(async (req, res) => {
  const p = paginate(req.query);
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ productId: rx }, { category: rx }];
  }
  const [data, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1, _id: 1 }).skip(p.skip).limit(p.limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json(pageResponse(data, total, p));
}));

router.get('/categories', wrap(async (req, res) => {
  const cats = await Product.distinct('category');
  res.json(cats.filter(Boolean).sort());
}));

router.get('/:id', wrap(async (req, res) => {
  const product = await Product.findOne({ productId: req.params.id }).lean();
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}));

router.post('/', wrap(async (req, res) => {
  const { category, weightG, photosQty, price } = req.body;
  const productId = req.body.productId || crypto.randomBytes(16).toString('hex');
  const product = await Product.create({ productId, category, weightG, photosQty, price });
  res.status(201).json(product);
}));

router.put('/:id', wrap(async (req, res) => {
  const { category, weightG, photosQty, price } = req.body;
  const product = await Product.findOneAndUpdate(
    { productId: req.params.id },
    { category, weightG, photosQty, price },
    { new: true, runValidators: true }
  );
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
}));

router.delete('/:id', wrap(async (req, res) => {
  const product = await Product.findOneAndDelete({ productId: req.params.id });
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ deleted: true });
}));

module.exports = router;
