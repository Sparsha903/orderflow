# OrderFlow – Server

## Run
1. Install MongoDB locally (or use Atlas) and `cp .env.example .env`
2. Put the Olist CSVs in `./data` (see data/README.txt)
3. `npm install`
4. `npm run seed`   (imports ~100k orders, takes a minute or two)
5. `npm run dev`    (API on http://localhost:5000)

## Endpoints
Orders      GET /api/orders  (status, from, to, q, sellerId, minValue, maxValue, sort, dir, page, limit)
            GET /api/orders/:id        PATCH /api/orders/:id/status
Products    GET/POST /api/products     GET/PUT/DELETE /api/products/:id     GET /api/products/categories
Customers   GET /api/customers         GET /api/customers/:id
Sellers     GET /api/sellers           GET /api/sellers/:id
Analytics   /api/analytics/ summary | monthly-orders | status-breakdown | top-sellers |
            seller-performance | categories | delivery-time | review-distribution |
            recent-reviews | payment-methods | orders-by-state
            (all accept ?from=YYYY-MM-DD&to=YYYY-MM-DD)
