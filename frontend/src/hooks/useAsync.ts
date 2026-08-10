import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError, type NormalisedError } from '@/lib/apiClient';

interface AsyncState<T> {
  data: T | null;
  isLoading: boolean;
  error: NormalisedError | null;
}

/**
 * One place that gets loading/error/stale-response handling right, so every
 * screen does not re-derive it. The `requestId` guard stops a slow response
 * from an earlier call overwriting a newer one.
 */
export const useAsync = <T>(
  fn: () => Promise<T>,
  deps: readonly unknown[] = [],
): AsyncState<T> & { reload: () => void } => {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    isLoading: true,
    error: null,
  });

  const requestId = useRef(0);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const data = await fn();
      if (!isMounted.current || id !== requestId.current) return;
      setState({ data, isLoading: false, error: null });
    } catch (error) {
      if (!isMounted.current || id !== requestId.current) return;
      setState({ data: null, isLoading: false, error: toApiError(error) });
    }
    // `fn` is intentionally excluded: callers pass an inline closure, so
    // including it would re-run on every render. `deps` is the real trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void run();
  }, [run]);

  return { ...state, reload: () => void run() };
};
