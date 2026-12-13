# OrderFlow – Client

React + Vite + Recharts + Axios + React Router.

## Run
1. Start the API first (`cd ../server && npm run dev` – it must be on port 5000)
2. `npm install`
3. `npm run dev`  → http://localhost:5173

Vite proxies `/api/*` to `http://localhost:5000` (see vite.config.js), so no CORS setup is needed.
If your API runs on another port, change it in `vite.config.js`.

## Pages
- Dashboard: KPIs, orders/revenue trend, status & payment split, top categories & sellers, delivery time (date-range filter)
- Orders: search, status/date filters, sorting, pagination, detail modal with status update
- Products: search, category filter, add / edit / delete
- Sellers: rating-vs-revenue scatter, ranked leaderboard, per-seller drill-down
- Reviews: score histogram (click to filter) + recent comments
