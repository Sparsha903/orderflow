import { useState } from 'react';
import api from '../api';
import { useApi, useDebounce } from '../hooks';
import { Card, Pagination, Modal, Loading, ErrorBox } from '../components/ui.jsx';
import { short, formatCategory, money2 } from '../utils';

const empty = { category: '', weightG: '', photosQty: '', price: '' };

export default function Products() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const dq = useDebounce(q);
  const { data, loading, error, reload } = useApi('/products', { q: dq, category, page, limit: 15 });
  const cats = useApi('/products/categories');

  const remove = async (p) => {
    if (!window.confirm('Delete this product?')) return;
    await api.delete(`/products/${p.productId}`);
    reload();
  };

  return (
    <>
      <div className="page-head">
        <h1>Products</h1>
        <button className="btn primary" onClick={() => setEditing('new')}>+ Add product</button>
      </div>
      <Card>
        <div className="filters wrap">
          <input placeholder="Search ID or category…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All categories</option>
            {cats.data?.map((c) => <option key={c} value={c}>{formatCategory(c)}</option>)}
          </select>
        </div>
        <ErrorBox error={error} />
        {loading && !data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Category</th><th className="right">Weight (g)</th><th className="right">Photos</th><th className="right">Price</th><th /></tr></thead>
              <tbody>
                {data?.data.map((p) => (
                  <tr key={p.productId}>
                    <td className="mono">{short(p.productId)}</td>
                    <td>{formatCategory(p.category)}</td>
                    <td className="right">{p.weightG ?? '—'}</td>
                    <td className="right">{p.photosQty ?? '—'}</td>
                    <td className="right">{p.price != null ? money2(p.price) : '—'}</td>
                    <td className="right">
                      <button className="btn" onClick={() => setEditing(p)}>Edit</button>{' '}
                      <button className="btn danger" onClick={() => remove(p)}>Delete</button>
                    </td>
                  </tr>
                ))}
                {data && !data.data.length && <tr><td colSpan="6" className="muted pad">No products found</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination {...data} onChange={setPage} />}
      </Card>
      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); cats.reload(); }}
        />
      )}
    </>
  );
}

function ProductForm({ product, onClose, onSaved }) {
  const [form, setForm] = useState(product ? { ...empty, ...product } : empty);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setErr('');
    const body = {
      category: form.category,
      weightG: form.weightG === '' ? undefined : Number(form.weightG),
      photosQty: form.photosQty === '' ? undefined : Number(form.photosQty),
      price: form.price === '' ? undefined : Number(form.price),
    };
    try {
      if (product) await api.put(`/products/${product.productId}`, body);
      else await api.post('/products', body);
      onSaved();
    } catch (e2) {
      setErr(e2.response?.data?.error || e2.message);
      setSaving(false);
    }
  };

  return (
    <Modal title={product ? 'Edit product' : 'Add product'} onClose={onClose}>
      <div className="form">
        <ErrorBox error={err} />
        <label>Category<input required value={form.category} onChange={set('category')} /></label>
        <label>Weight (g)<input type="number" min="0" value={form.weightG ?? ''} onChange={set('weightG')} /></label>
        <label>Photos<input type="number" min="0" value={form.photosQty ?? ''} onChange={set('photosQty')} /></label>
        <label>Price<input type="number" min="0" step="0.01" value={form.price ?? ''} onChange={set('price')} /></label>
        <div className="row end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="button" className="btn primary" disabled={saving || !form.category} onClick={submit}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
