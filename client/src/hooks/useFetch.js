import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../utils/errors.js';

/**
 * Run an async loader and track `{ data, loading, error }`.
 * @template T
 * @param {() => Promise<T>} loader Function returning a promise.
 * @param {Array<any>} deps Re-run when these change.
 * @returns {{data:T|null, loading:boolean, error:string, reload:() => void}}
 */
export default function useFetch(loader, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loader()
      .then((res) => active && setData(res))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}
