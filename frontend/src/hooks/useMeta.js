import { useEffect, useState } from "react";
import { api } from "../api";

// Departments, statuses and AI availability, fetched once and shared.
let cache = null;
let pending = null;

function load() {
  if (!pending) {
    pending = Promise.all([api("/departments"), api("/ai/status").catch(() => ({ enabled: false }))])
      .then(([meta, ai]) => (cache = { ...meta, aiEnabled: ai.enabled }))
      .catch((err) => {
        pending = null;
        throw err;
      });
  }
  return pending;
}

export function useMeta() {
  const [meta, setMeta] = useState(cache);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (cache) return;
    load().then(setMeta, (e) => setError(e.message));
  }, []);
  return { meta, error, departments: meta?.departments || [] };
}
