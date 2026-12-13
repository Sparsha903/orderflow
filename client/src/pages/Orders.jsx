import { useState } from 'react';
import api from '../api';
import { useApi, useDebounce } from '../hooks';
import { Card, Pagination, Modal, Loading, ErrorBox, Stars, StatusBadge } from '../components/ui.jsx';
import { money2, dateStr, short, formatPlace, formatCategory, STATUSES } from '../utils';

export default function Orders() {
  const [f, setF] = useState({ q: '', status: '', from: '', to: '', sort: 'purchasedAt', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const q = useDebounce(f.q);
  const { data, loading, error, reload } = useApi('/orders', { ...f, q, page, limit: 15 });

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  const toggleSort = (field) => {
    setF({ ...f, sort: field, dir: f.sort === field && f.dir === 'desc' ? 'asc' : 'desc' });
    setPage(1);
  };
  const arrow = (field) => (f.sort === field ? (f.dir === 'desc' ? ' ↓' : ' ↑') : '');

  return (
    <>
      <div className="page-head"><h1>Orders</h1></div>
      <Card>
        <div className="filters wrap">
          <input placeholder="Search order ID…" value={f.q} onChange={set('q')} />
          <select value={f.status} onChange={set('status')}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label>From <input type="date" value={f.from} onChange={set('from')} /></label>
          <label>To <input type="date" value={f.to} onChange={set('to')} /></label>
        </div>
        <ErrorBox error={error} />
        {loading && !data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="right">Items</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th className="sortable" onClick={() => toggleSort('purchasedAt')}>Purchased{arrow('purchasedAt')}</th>
                  <th>Delivered</th>
                  <th className="sortable right" onClick={() => toggleSort('totalValue')}>Total{arrow('totalValue')}</th>
                  <th>Rating</th>
                  <th>ID</th>
                </tr>
              </thead>
              <tbody>
                {data?.data.map((o) => (
                  <tr key={o.orderId} className="clickable" onClick={() => setOpenId(o.orderId)}>
                    <td>{formatCategory(o.mainCategory)}</td>
                    <td className="right">{o.itemCount ?? '—'}</td>
                    <td>{formatPlace(o.customerCity, o.customerState)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td>{dateStr(o.purchasedAt)}</td>
                    <td className={!o.deliveredAt ? 'muted' : ''}>{dateStr(o.deliveredAt, 'Not delivered')}</td>
                    <td className="right">{money2(o.totalValue)}</td>
                    <td>{o.review?.score ? <Stars score={o.review.score} /> : '—'}</td>
                    <td className="mono muted small">{short(o.orderId)}</td>
                  </tr>
                ))}
                {data && !data.data.length && <tr><td colSpan="9" className="muted pad">No orders match these filters</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination {...data} onChange={setPage} />}
      </Card>
      {openId && <OrderDetail id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}

function OrderDetail({ id, onClose, onChanged }) {
  const { data: o, loading, error, reload } = useApi(`/orders/${id}`);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const updateStatus = async (status) => {
    setSaving(true); setMsg('');
    try {
      await api.patch(`/orders/${id}/status`, { status });
      setMsg('Status updated');
      reload(); onChanged();
    } catch (e) {
      setMsg(e.response?.data?.error || e.message);
    } finally { setSaving(false); }
  };

  return (
    <Modal title="Order details" onClose={onClose}>
      {loading && !o ? <Loading /> : <ErrorBox error={error} />}
      {o && (
        <div className="detail">
          <div className="mono small muted">{o.orderId}</div>
          <div className="row">
            <label>Status
              <select value={o.status} disabled={saving} onChange={(e) => updateStatus(e.target.value)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            {msg && <span className="muted">{msg}</span>}
          </div>
          <dl>
            <dt>Purchased</dt><dd>{dateStr(o.purchasedAt)}</dd>
            <dt>Delivered</dt><dd>{dateStr(o.deliveredAt, 'Not delivered')}</dd>
            <dt>Estimated</dt><dd>{dateStr(o.estimatedDelivery)}</dd>
            <dt>Customer</dt><dd className="mono">{short(o.customerId)}</dd>
            <dt>Total</dt><dd><b>{money2(o.totalValue)}</b></dd>
          </dl>
          <h4>Items ({o.items.length})</h4>
          <table>
            <thead><tr><th>Category</th><th>Seller</th><th className="right">Price</th><th className="right">Freight</th></tr></thead>
            <tbody>
              {o.items.map((i, idx) => (
                <tr key={idx}><td>{formatCategory(i.category)}</td><td className="mono">{short(i.sellerId)}</td>
                  <td className="right">{money2(i.price)}</td><td className="right">{money2(i.freight)}</td></tr>
              ))}
            </tbody>
          </table>
          <h4>Payments</h4>
          <ul>
            {o.payments.map((p, idx) => (
              <li key={idx}>{p.type} · {p.installments}x · {money2(p.value)}</li>
            ))}
          </ul>
          {o.review?.score && (
            <>
              <h4>Review</h4>
              <Stars score={o.review.score} />
              {o.review.title && <div><b>{o.review.title}</b></div>}
              {o.review.comment && <p>{o.review.comment}</p>}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
