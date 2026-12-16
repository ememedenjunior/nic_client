import { useCallback, useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../utils/api";

/**
 * Loads data from the API and keeps it in step with the server.
 *
 *   const res = useResource("/staff/me/dashboard", { params: { day } });
 *   res.data / res.loading / res.error / res.reload()
 *
 * `data` stays null until the first successful load (so pages can show
 * skeletons), and keeps the previous value while reloading.
 * Pass `refreshMs` to poll, `enabled: false` to wait.
 */
export default function useResource(url, { params, refreshMs, enabled = true, select } = {}) {
  const key = JSON.stringify(params || {});
  const [state, setState] = useState({ data: null, loading: enabled, error: "" });
  const alive = useRef(true);
  const selectRef = useRef(select);
  selectRef.current = select;

  const load = useCallback(
    async (quiet) => {
      if (!url || !enabled) return;
      if (!quiet) setState((s) => ({ ...s, loading: true, error: "" }));
      try {
        const { data } = await api.get(url, { params: JSON.parse(key) });
        if (alive.current) {
          setState({ data: selectRef.current ? selectRef.current(data) : data, loading: false, error: "" });
        }
      } catch (e) {
        if (alive.current) {
          setState((s) => ({ ...s, loading: false, error: errorMessage(e, "Could not load this section") }));
        }
      }
    },
    [url, key, enabled],
  );

  useEffect(() => {
    alive.current = true;
    load(false);
    return () => {
      alive.current = false;
    };
  }, [load]);

  useEffect(() => {
    if (!refreshMs || !enabled) return undefined;
    const t = setInterval(() => load(true), refreshMs);
    return () => clearInterval(t);
  }, [refreshMs, enabled, load]);

  return { ...state, reload: () => load(false), refresh: () => load(true) };
}

/**
 * Runs a write request, reports success/failure with a toast and returns true
 * on success. Pair with a resource's reload().
 */
export function useAction(toast) {
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (fn, successMessage) => {
      setBusy(true);
      try {
        const res = await fn();
        if (successMessage) toast(typeof successMessage === "function" ? successMessage(res) : successMessage, "success");
        return res === undefined ? true : res;
      } catch (e) {
        toast(errorMessage(e, "That did not work. Please try again."), "error");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );
  return [run, busy];
}
