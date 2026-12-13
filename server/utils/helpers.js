const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const paginate = (query) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 20, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

const pageResponse = (data, total, { page, limit }) => ({
  data,
  page,
  limit,
  total,
  pages: Math.ceil(total / limit),
});

// builds a $match on purchasedAt from ?from=YYYY-MM-DD&to=YYYY-MM-DD
const dateMatch = (query, field = 'purchasedAt') => {
  const m = {};
  if (query.from) m.$gte = new Date(query.from);
  if (query.to) {
    const to = new Date(query.to);
    to.setHours(23, 59, 59, 999);
    m.$lte = to;
  }
  return Object.keys(m).length ? { [field]: m } : {};
};

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { escapeRegex, paginate, pageResponse, dateMatch, wrap };
