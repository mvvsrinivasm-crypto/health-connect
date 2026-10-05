import { useEffect, useRef, useCallback } from 'react';

export default function usePolling(fetchCallback, interval = 10000) {
  const timeoutRef = useRef(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef(null);
  const errorCountRef = useRef(0);

  const startPolling = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (!isMountedRef.current) return;

    // Use exponential backoff if there are errors, max 60s
    const backoffDelay = Math.min(interval * Math.pow(2, errorCountRef.current), 60000);

    timeoutRef.current = setTimeout(async () => {
      if (document.hidden) {
        startPolling(); // just wait and try again
        return;
      }
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        await fetchCallback(abortControllerRef.current.signal);
        errorCountRef.current = 0; // reset on success
      } catch (error) {
        if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
          errorCountRef.current += 1;
        }
      } finally {
        if (isMountedRef.current) {
          startPolling();
        }
      }
    }, errorCountRef.current > 0 ? backoffDelay : interval);
  }, [fetchCallback, interval]);

  useEffect(() => {
    isMountedRef.current = true;
    startPolling();

    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, [startPolling]);

  const forceFetch = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    try {
      await fetchCallback(abortControllerRef.current.signal);
      errorCountRef.current = 0;
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
        errorCountRef.current += 1;
      }
    } finally {
      if (isMountedRef.current) {
        startPolling();
      }
    }
  }, [fetchCallback, startPolling]);

  return { forceFetch };
}
