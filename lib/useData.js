'use client';
import { useEffect, useState, useCallback, useRef } from 'react';

// Runs an async loader and tracks loading / error state. Call reload() to refetch.
export function useData(fn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fnRef.current());
    } catch (e) {
      setError(e.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, deps);
  return { data, loading, error, reload: load, setData };
}
