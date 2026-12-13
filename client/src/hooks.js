import { useCallback, useEffect, useState } from 'react';
import api from './api';

// GET helper. Pass null as path to skip. Returns { data, loading, error, reload }.
export function useApi(path, params = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  const key = path + JSON.stringify(params) + tick;

  useEffect(() => {
    if (!path) { setData(null); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api.get(path, { params })
      .then((r) => !cancelled && setData(r.data))
      .catch((e) => !cancelled && setError(e.response?.data?.error || e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}

export function useDebounce(value, delay = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
