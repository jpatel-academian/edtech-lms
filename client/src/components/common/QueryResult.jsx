import { getErrorMessage } from '../../utils/errors.js';
import ErrorMessage from './ErrorMessage.jsx';
import Loader from './Loader.jsx';

/**
 * Renders the loading / error state of a `useQuery` result, otherwise calls `children(data)`.
 * Cached data stays visible while a background refresh runs.
 * @param {{query: {data?: any, loading: boolean, error?: unknown, refetch: Function}, children: (data: any) => import('react').ReactNode}} props
 */
export default function QueryResult({ query: { data, loading, error, refetch }, children }) {
  if (error && !data) return <ErrorMessage message={getErrorMessage(error)} onRetry={refetch} />;
  if (!data) return loading ? <Loader /> : null;
  return children(data);
}
