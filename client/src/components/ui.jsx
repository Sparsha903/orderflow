export const Card = ({ title, subtitle, children, actions, className = '' }) => (
  <section className={`card ${className}`}>
    {(title || subtitle || actions) && (
      <div className="card-head">
        <div>
          {title && <h3>{title}</h3>}
          {subtitle && <p className="card-sub">{subtitle}</p>}
        </div>
        <div>{actions}</div>
      </div>
    )}
    {children}
  </section>
);

export const Kpi = ({ label, value, sub }) => (
  <div className="kpi">
    <div className="kpi-label">{label}</div>
    <div className="kpi-value">{value}</div>
    {sub && <div className="kpi-sub">{sub}</div>}
  </div>
);

export const Loading = () => <div className="muted pad">Loading…</div>;
export const ErrorBox = ({ error }) => (error ? <div className="error">⚠ {error}</div> : null);

// Wraps a chart with loading / error / empty handling
export const ChartBox = ({ state, height = 280, children }) => {
  if (state.loading) return <Loading />;
  if (state.error) return <ErrorBox error={state.error} />;
  if (!state.data || (Array.isArray(state.data) && !state.data.length)) return <div className="muted pad">No data</div>;
  return <div style={{ height }}>{children}</div>;
};

export function Pagination({ page, pages, total, onChange }) {
  if (!pages) return null;
  return (
    <div className="pagination">
      <span className="muted">{total?.toLocaleString()} results</span>
      <div>
        <button className="btn" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Prev</button>
        <span className="page-num">Page {page} of {pages}</span>
        <button className="btn" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next →</button>
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-head">
          <h3>{title}</h3>
          <button className="btn" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Stars = ({ score }) => (
  <span className="stars" title={`${score}/5`}>
    {'★'.repeat(score || 0)}<span className="dim">{'★'.repeat(5 - (score || 0))}</span>
  </span>
);

export const StatusBadge = ({ status }) => (
  <span className={`badge ${status}`}>
    <span className="status-dot" />
    {status}
  </span>
);
