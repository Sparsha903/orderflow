# OrderFlow

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-6-CA4245?logo=reactrouter&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-2-22B5BF)
![Axios](https://img.shields.io/badge/Axios-1.7-5A29E4?logo=axios&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?logo=nodedotjs&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-8-880000)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)

An e-commerce analytics and order-management web application built on the **Olist Brazilian E-Commerce** dataset (Sept 2016 – Oct 2018, ~99,441 orders, ~32,951 products, and ~3,095 sellers).

## Features

- **Dashboard**: KPI summary cards (orders, revenue, AOV, rating, delivery time, cancellations), monthly orders & revenue trend, order status breakdown, payment method split, top product categories and seller cities by revenue, delivery time & late-delivery rate, and date-range presets (`2017`, `2018`, `All time`).
- **Orders**: Search by order ID, filter by status and date range, sort by purchase date or total value, paginate results, and open an order detail modal to inspect items/payments/reviews and update fulfillment status.
- **Products**: Search by ID or category, filter by category, and create, edit, or delete products.
- **Sellers**: Rating-vs-revenue scatter plot (dot size = order count), ranked leaderboard, and a per-seller drill-down modal with monthly revenue and top categories.
- **Reviews**: Interactive 1–5★ score histogram (click a bar to filter comments), average score & 4–5★ share summary, and recent Portuguese customer comments with English translations.

## Tech Stack

- **Frontend**: React 18, Vite 5, React Router 6, Recharts, Axios
- **Backend**: Node.js, Express 4, Mongoose 8, `csv-parser`, `dotenv`, `cors`, `morgan`
- **Database**: MongoDB (local or MongoDB Atlas)

## Project Structure

- `client/` — React + Vite SPA (runs on `http://localhost:5173`, proxies `/api/*` to the backend)
- `server/` — Express REST API, Mongoose models, and CSV seed script (`server/scripts/seed.js`)

## Local Setup

1. **Configure the server**:
   ```bash
   cd server
   cp .env.example .env
   # Set MONGO_URI (and PORT if needed; Vite proxies /api to the port in client/vite.config.js)
   npm install
   ```
2. **Seed the database** (place the Olist CSV files listed in `server/data/README.txt` into `server/data/`):
   ```bash
   npm run seed
   ```
3. **Start the API and client**:
   ```bash
   # Terminal 1 (from server/)
   npm run dev

   # Terminal 2 (from client/)
   npm install
   npm run dev
   ```
