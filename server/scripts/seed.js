/**
 * Imports the Olist Brazilian E-Commerce CSVs into MongoDB.
 * Usage:  put the CSVs in server/data/  then  npm run seed
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const mongoose = require('mongoose');

const Customer = require('../models/Customer');
const Seller = require('../models/Seller');
const Product = require('../models/Product');
const Order = require('../models/Order');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const FILES = {
  customers: 'olist_customers_dataset.csv',
  sellers: 'olist_sellers_dataset.csv',
  products: 'olist_products_dataset.csv',
  translation: 'product_category_name_translation.csv',
  orders: 'olist_orders_dataset.csv',
  items: 'olist_order_items_dataset.csv',
  payments: 'olist_order_payments_dataset.csv',
  reviews: 'olist_order_reviews_dataset.csv',
};

const readCsv = (file) =>
  new Promise((resolve, reject) => {
    const full = path.join(DATA_DIR, file);
    if (!fs.existsSync(full)) return reject(new Error(`Missing file: ${full}`));
    const rows = [];
    fs.createReadStream(full)
      .pipe(csv({ mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').trim() }))
      .on('data', (r) => rows.push(r))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });

const date = (v) => (v ? new Date(v.replace(' ', 'T') + 'Z') : undefined);
const num = (v) => (v === '' || v === undefined ? undefined : Number(v));

async function insertBatches(Model, docs, size = 5000) {
  for (let i = 0; i < docs.length; i += size) {
    await Model.insertMany(docs.slice(i, i + size), { ordered: false });
    process.stdout.write(`\r  ${Model.modelName}: ${Math.min(i + size, docs.length)}/${docs.length}`);
  }
  process.stdout.write('\n');
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/orderflow');
  console.log('Connected. Reading CSVs from', DATA_DIR);

  const [customers, sellers, products, translation, orders, items, payments, reviews] =
    await Promise.all(Object.values(FILES).map(readCsv));

  console.log('Clearing existing data...');
  await Promise.all([Customer, Seller, Product, Order].map((M) => M.deleteMany({})));

  // translate Portuguese category names to English
  const tr = Object.fromEntries(translation.map((t) => [t.product_category_name, t.product_category_name_english]));
  const categoryOf = {};

  console.log('Importing customers, sellers, products...');
  await insertBatches(Customer, customers.map((c) => ({
    customerId: c.customer_id,
    customerUniqueId: c.customer_unique_id,
    zip: c.customer_zip_code_prefix,
    city: c.customer_city,
    state: c.customer_state,
  })));

  await insertBatches(Seller, sellers.map((s) => ({
    sellerId: s.seller_id, city: s.seller_city, state: s.seller_state,
  })));

  await insertBatches(Product, products.map((p) => {
    const category = tr[p.product_category_name] || p.product_category_name || 'unknown';
    categoryOf[p.product_id] = category;
    return {
      productId: p.product_id,
      category,
      weightG: num(p.product_weight_g),
      photosQty: num(p.product_photos_qty),
    };
  }));

  console.log('Building orders (embedding items, payments, reviews)...');
  const group = (rows, key) => {
    const m = new Map();
    for (const r of rows) {
      if (!m.has(r[key])) m.set(r[key], []);
      m.get(r[key]).push(r);
    }
    return m;
  };
  const itemsBy = group(items, 'order_id');
  const paymentsBy = group(payments, 'order_id');

  // one review per order: keep the most recent
  const reviewBy = new Map();
  for (const r of reviews) {
    const cur = reviewBy.get(r.order_id);
    if (!cur || (r.review_answer_timestamp || '') > (cur.review_answer_timestamp || '')) {
      reviewBy.set(r.order_id, r);
    }
  }

  const orderDocs = orders.map((o) => {
    const its = (itemsBy.get(o.order_id) || []).map((i) => ({
      productId: i.product_id,
      sellerId: i.seller_id,
      category: categoryOf[i.product_id] || 'unknown',
      price: num(i.price),
      freight: num(i.freight_value),
    }));
    const pays = (paymentsBy.get(o.order_id) || []).map((p) => ({
      type: p.payment_type,
      installments: num(p.payment_installments),
      value: num(p.payment_value),
    }));
    const totalValue = pays.length
      ? pays.reduce((s, p) => s + (p.value || 0), 0)
      : its.reduce((s, i) => s + (i.price || 0) + (i.freight || 0), 0);

    const rv = reviewBy.get(o.order_id);
    return {
      orderId: o.order_id,
      customerId: o.customer_id,
      status: o.order_status,
      purchasedAt: date(o.order_purchase_timestamp),
      approvedAt: date(o.order_approved_at),
      deliveredAt: date(o.order_delivered_customer_date),
      estimatedDelivery: date(o.order_estimated_delivery_date),
      items: its,
      payments: pays,
      totalValue: +totalValue.toFixed(2),
      review: rv ? {
        score: num(rv.review_score),
        title: rv.review_comment_title || undefined,
        comment: rv.review_comment_message || undefined,
        createdAt: date(rv.review_creation_date),
      } : undefined,
    };
  });

  await insertBatches(Order, orderDocs);
  console.log('Done.');
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error('\nSeed failed:', e.message);
  process.exit(1);
});
