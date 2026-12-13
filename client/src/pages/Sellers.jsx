import { useState } from 'react';
import {
  ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, CartesianGrid,
  LineChart, Line,
} from 'recharts';
import { useApi } from '../hooks';
import { Card, ChartBox, Loading, ErrorBox, Modal, Kpi } from '../components/ui.jsx';
import { money, compactMoney, compactNum, num, short, formatPlace, formatCategory, COLORS } from '../utils';

function SellerScatterTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '8px 10px', fontSize: 12 }}>
      <div style={{ fontWeight: 600 }}>{formatPlace(d.city, d.state)}</div>
      <div className="sub-id" style={{ marginBottom: 4 }}>{short(d.sellerId)}</div>
      <div>Rating: <b>{d.avgScore} ★</b></div>
      <div>Revenue: <b>{money(d.revenue)}</b></div>
      <div>Orders: <b>{num(d.orderCount)}</b></div>
    </div>
  );
}

export default function Sellers() {
  const [sort, setSort] = useState('revenue');
  const [minOrders, setMinOrders] = useState(10);
  const [selected, setSelected] = useState(null);
  const top = useApi('/analytics/top-sellers', { sort, minOrders, limit: 15 });
  const perf = useApi('/analytics/seller-performance', { minOrders });

  return (
    <>
      <div className="page-head">
        <h1>Sellers</h1>
        <div className="filters">
          <label>Rank by
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="revenue">Revenue</option>
              <option value="orders">Orders</option>
              <option value="score">Rating</option>
            </select>
          </label>
          <label>Min orders
            <input type="number" min="1" value={minOrders} onChange={(e) => setMinOrders(Math.max(1, +e.target.value || 1))} style={{ width: 80 }} />
          </label>
        </div>
      </div>

      <Card
        title="Rating vs revenue"
        subtitle="Dot size = number of orders (excludes canceled and unavailable orders; zoomed to 3–5★)"
      >
        <ChartBox state={perf} height={320}>
          <ResponsiveContainer>
            <ScatterChart margin={{ left: 16, right: 20, bottom: 20, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                type="number"
                dataKey="avgScore"
                name="Average rating"
                domain={[3, 5]}
                allowDataOverflow
                fontSize={12}
                label={{ value: 'Average rating', position: 'insideBottom', offset: -10, fontSize: 12, fill: '#6b7280' }}
              />
              <YAxis
                type="number"
                dataKey="revenue"
                name="Revenue"
                fontSize={12}
                tickFormatter={compactNum}
                label={{ value: 'Revenue', angle: -90, position: 'insideLeft', offset: -4, fontSize: 12, fill: '#6b7280' }}
              />
              <ZAxis type="number" dataKey="orderCount" range={[30, 220]} name="Orders" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<SellerScatterTooltip />} />
              <Scatter data={perf.data} fill={COLORS[0]} fillOpacity={0.6} onClick={(d) => setSelected(d.sellerId)} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartBox>
      </Card>

      <Card
        title="Leaderboard"
        subtitle="Click any seller to inspect monthly revenue and top categories"
      >
        <ErrorBox error={top.error} />
        {top.loading && !top.data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Seller</th><th className="right">Orders</th><th className="right">Revenue</th><th className="right">Rating</th></tr></thead>
              <tbody>
                {top.data?.map((s, i) => (
                  <tr key={s.sellerId} className="clickable" onClick={() => setSelected(s.sellerId)}>
                    <td>{i + 1}</td>
                    <td>
                      <div>{formatPlace(s.city, s.state)}</div>
                      <div className="sub-id">{short(s.sellerId)}</div>
                    </td>
                    <td className="right">{num(s.orderCount)}</td>
                    <td className="right">{compactMoney(s.revenue)}</td>
                    <td className="right">{s.avgScore ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {selected && <SellerDetail id={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function SellerDetail({ id, onClose }) {
  const { data, loading, error } = useApi(`/sellers/${id}`);
  return (
    <Modal title="Seller performance" onClose={onClose}>
      {loading ? <Loading /> : <ErrorBox error={error} />}
      {data && (
        <div className="detail">
          <div>
            <b>{formatPlace(data.seller.city, data.seller.state)}</b>
            <div className="sub-id">{data.seller.sellerId}</div>
          </div>
          <div className="kpis three" style={{ marginTop: 12 }}>
            <Kpi label="Revenue" value={compactMoney(data.stats.revenue)} />
            <Kpi label="Orders" value={num(data.stats.orderCount)} />
            <Kpi label="Rating" value={data.stats.avgScore ? `${data.stats.avgScore.toFixed(2)} ★` : '—'} />
          </div>
          <h4>Monthly revenue</h4>
          <div style={{ height: 200 }}>
            <ResponsiveContainer>
              <LineChart data={data.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="_id" fontSize={11} />
                <YAxis fontSize={11} tickFormatter={compactNum} />
                <Tooltip formatter={(v) => money(v)} />
                <Line type="monotone" dataKey="revenue" stroke={COLORS[0]} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <h4>Top categories</h4>
          <ul>{data.topCategories.map((c) => <li key={c._id}>{formatCategory(c._id)} · {compactMoney(c.revenue)}</li>)}</ul>
        </div>
      )}
    </Modal>
  );
}
