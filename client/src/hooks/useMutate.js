import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../utils/errors.js';

/**
 * `useMutation` that toasts API errors for you.
 * `run(variables, { success, onError })` resolves with the mutation data, or `null` when it failed.
 * @param {import('@apollo/client').DocumentNode} document
 * @param {object} [options] Any `useMutation` option (`update`, `refetchQueries`, ...).
 * @returns {[(variables?: object, opts?: {success?: string, onError?: (err: unknown) => void}) => Promise<any>, boolean]}
 */
export default function useMutate(document, options) {
  const [mutate, { loading }] = useMutation(document, options);

  const run = useCallback(async (variables, { success, onError } = {}) => {
    try {
      const { data } = await mutate({ variables });
      if (success) toast.success(success);
      return data;
    } catch (err) {
      toast.error(getErrorMessage(err));
      onError?.(err);
      return null;
    }
  }, [mutate]);

  return [run, loading];
}
