import { useState, useEffect, useCallback } from "react";

/**
 * Generic hook for calling an async API function.
 *
 * Usage:
 *   const { data, loading, error, refetch } = useApi(getPlayers);
 *
 * @param {Function} apiFn      - The API function to call (from utils/api.js)
 * @param {Array}    deps       - Re-fetch when these change (default: [])
 * @param {boolean}  immediate  - Fetch immediately on mount (default: true)
 */
export function useApi(apiFn, deps = [], immediate = true) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error,   setError]   = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFn();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (immediate) fetch();
  }, [fetch, immediate]);

  return { data, loading, error, refetch: fetch };
}
