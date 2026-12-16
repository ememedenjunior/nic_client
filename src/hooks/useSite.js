import { useEffect, useState } from "react";
import api from "../utils/api";

// Website content (contact details, programs, tuition...) lives on the server
// (GET /site) and is edited by the SuperAdmin. One request is shared by every
// page; a failed request is retried the next time a page asks.
let cached = null;
let inflight = null;

const load = () => {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = api
      .get("/site")
      .then(({ data }) => {
        cached = data.content || {};
        return cached;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
};

export const refreshSite = () => {
  cached = null;
  return load();
};

/** { content, loading, error }. `content.<block>` is undefined until loaded. */
export default function useSite() {
  const [state, setState] = useState({ content: cached || {}, loading: !cached, error: false });
  useEffect(() => {
    let off = false;
    load()
      .then((content) => !off && setState({ content, loading: false, error: false }))
      .catch(() => !off && setState({ content: {}, loading: false, error: true }));
    return () => {
      off = true;
    };
  }, []);
  return state;
}
