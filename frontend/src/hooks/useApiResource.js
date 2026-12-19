import { useCallback, useEffect, useState } from "react";

// Reusable read-only API request lifecycle. No simulated fallback.
export function useApiResource(request, { enabled = true } = {}) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({
    data: null,
    loading: enabled,
    error: null,
  });

  const refresh = useCallback(() => {
    setVersion((previous) => previous + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    let active = true;

    setState({ data: null, loading: true, error: null });

    async function load() {
      try {
        const data = await request({ signal: controller.signal });

        if (active && !controller.signal.aborted) {
          setState({ data, loading: false, error: null });
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setState({
            data: null,
            loading: false,
            error: error?.message || "Unable to retrieve backend data.",
          });
        }
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [request, enabled, version]);

  return { ...state, refresh };
}
