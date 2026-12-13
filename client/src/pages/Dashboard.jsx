import { useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';
import { useApi } from '../hooks';
import { Card, Kpi, ChartBox, Loading, ErrorBox } from '../components/ui.jsx';
import { money, compactMoney, compactNum, num, short, titleCase, formatPlace, formatCategory, COLORS } from '../utils';

const PRESETS = [
  { label: '2017', from: '2017-01-01', to: '2017-12-31' },
  { label: '2018', from: '2018-01-01', to: '2018-12-31' },
  { label: 'All time', from: '', to: '' },
];

export default function Dashboard() {
  const [range, setRange] = useState({ from: '', to: '' });
  const summary = useApi('/analytics/summary', range);
  const monthly = useApi('/analytics/monthly-orders', range);
  const status = useApi('/analytics/status-breakdown', range);
  const categories = useApi('/analytics/categories', { ...range, limit: 8 });
  const sellers = useApi('/analytics/top-sellers', { ...range, limit: 8 });
  const payments = useApi('/analytics/payment-methods', range);
  const delivery = useApi('/analytics/delivery-time', range);
  const s = summary.data;

  const statusTotal = (status.data || []).reduce((sum, item) => sum + item.count, 0);
  const categoryData = (categories.data || []).map((c) => ({ ...c, label: formatCategory(c.category) }));
  const sellerData = (sellers.data || []).map((x) => ({
    ...x,
    cityLabel: x.city ? titleCase(x.city) : short(x.sellerId),
    fullLabel: `${formatPlace(x.city, x.state)} (${short(x.sellerId)})`,
  }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <div className="info-note">Dataset covers Sept 2016 to Oct 2018</div>
        </div>
        <div className="filters wrap">
          {PRESETS.map((p) => {
            const active = range.from === p.from && range.to === p.to;
            return (
              <button
                key={p.label}
                type="button"
                className={`btn ${active ? 'active' : ''}`}
                onClick={() => setRange({ from: p.from, to: p.to })}
              >
                {p.label}
              </button>
            );
          })}
          <label>From <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
          <label>To <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
        </div>
      </div>

      {summary.loading && !s ? <Loading /> : <ErrorBox error={summary.error} />}
      {s && (
        <div className="kpis">
          <Kpi label="Total orders" value={num(s.totalOrders)} sub={`${num(s.uniqueCustomers)} unique customers`} />
          <Kpi label="Revenue" value={compactMoney(s.revenue)} sub="excl. canceled / unavailable" />
          <Kpi label="Avg order value" value={compactMoney(s.avgOrderValue)} />
          <Kpi label="Avg rating" value={s.avgScore ? `${s.avgScore} ★` : '—'} />
          <Kpi label="Avg delivery" value={s.avgDeliveryDays ? `${s.avgDeliveryDays} days` : '—'} />
          <Kpi label="Canceled" value={num(s.canceled)} sub={`${num(s.delivered)} delivered`} />
        </div>
      )}

      <div className="grid-2">
        <Card
          title="Orders & revenue over time"
          subtitle="Monthly order count and revenue (revenue excludes canceled and unavailable orders)"
          className="span-2"
        >
          <ChartBox state={monthly} height={300}>
            <ResponsiveContainer>
              <LineChart data={monthly.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis yAxisId="l" fontSize={12} tickFormatter={compactNum} />
                <YAxis yAxisId="r" orientation="right" fontSize={12} tickFormatter={compactNum} />
                <Tooltip formatter={(v, n) => (n === 'revenue' ? money(v) : num(v))} />
                <Legend />
                <Line yAxisId="l" type="monotone" dataKey="orders" stroke={COLORS[0]} strokeWidth={2} dot={false} />
                <Line yAxisId="r" type="monotone" dataKey="revenue" stroke={COLORS[2]} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card
          title="Order status"
          subtitle="Share of all orders by current fulfillment status"
        >
          {status.loading ? <Loading /> : status.error ? <ErrorBox error={status.error} /> : !status.data?.length ? <div className="muted pad">No data</div> : (
            <div className="status-bars">
              {status.data.map((item, i) => {
                const pct = statusTotal ? (item.count / statusTotal) * 100 : 0;
                const color = COLORS[i % COLORS.length];
                return (
                  <div key={item.status} className="status-bar-row">
                    <div className="status-bar-label">
                      <span className="status-bar-dot" style={{ background: color }} />
                      <span>{item.status}</span>
                    </div>
                    <div className="status-bar-track">
                      <div className="status-bar-fill" style={{ width: `${Math.max(pct, 1.5)}%`, background: color }} />
                    </div>
                    <div className="status-bar-val">{pct.toFixed(1)}% ({compactNum(item.count)})</div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          title="Payment methods (value)"
          subtitle="Total payment volume split by payment type"
        >
          <ChartBox state={payments}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={(payments.data || []).map((p) => ({ ...p, label: titleCase(String(p.method || '').replace(/_/g, ' ')) }))}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={55}
                  outerRadius={95}
                >
                  {(payments.data || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => money(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card
          title="Top categories by revenue"
          subtitle="Highest-grossing product categories (excludes canceled and unavailable orders)"
        >
          <ChartBox state={categories}>
            <ResponsiveContainer>
              <BarChart data={categoryData} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" fontSize={12} tickFormatter={compactNum} />
                <YAxis type="category" dataKey="label" fontSize={11} width={140} />
                <Tooltip formatter={(v) => money(v)} />
                <Bar dataKey="revenue" fill={COLORS[0]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card
          title="Top sellers by revenue"
          subtitle="Top-performing seller cities by item revenue (excludes canceled and unavailable orders)"
        >
          <ChartBox state={sellers}>
            <ResponsiveContainer>
              <BarChart data={sellerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="cityLabel" fontSize={11} interval={0} angle={-15} textAnchor="end" height={45} />
                <YAxis fontSize={12} tickFormatter={compactNum} />
                <Tooltip
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                  formatter={(v) => [money(v), 'Revenue']}
                />
                <Bar dataKey="revenue" fill={COLORS[2]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card
          title="Delivery time & late deliveries"
          subtitle="Monthly average days to deliver and share of orders arriving after estimated date"
          className="span-2"
        >
          <ChartBox state={delivery}>
            <ResponsiveContainer>
              <LineChart data={delivery.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis yAxisId="l" fontSize={12} unit="d" />
                <YAxis yAxisId="r" orientation="right" fontSize={12} unit="%" />
                <Tooltip />
                <Legend />
                <Line yAxisId="l" type="monotone" dataKey="avgDays" name="Average delivery time (days)" stroke={COLORS[3]} strokeWidth={2} dot={false} />
                <Line yAxisId="r" type="monotone" dataKey="lateRate" name="Delivered late (%)" stroke={COLORS[4]} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>
      </div>
    </>
  );
}
