import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from './api.js';

let lastKnownVersion = null;

export function useApi(url, deps = []) {
  const [state, set] = useState({ data: null, loading: true, error: null });
  const versionRef = useRef(lastKnownVersion);

  const fetchNow = useCallback((silent = false) => {
    if (!url) return Promise.resolve();
    if (!silent) set((s) => ({ ...s, loading: true, error: null }));
    return api
      .get(url)
      .then((r) => {
        const hdrVer = Number(r.headers?.['x-content-version'] || r.data?.contentVersion || 0);
        if (hdrVer) {
          lastKnownVersion = hdrVer;
          versionRef.current = hdrVer;
        }
        set({ data: r.data, loading: false, error: null });
      })
      .catch((e) => set({ data: null, loading: false, error: e.response?.status === 404 ? 'notfound' : 'error' }));
  }, [url]);

  useEffect(() => {
    let alive = true;
    set((s) => ({ ...s, loading: true, error: null }));
    api
      .get(url)
      .then((r) => {
        if (!alive) return;
        const hdrVer = Number(r.headers?.['x-content-version'] || r.data?.contentVersion || 0);
        if (hdrVer) {
          lastKnownVersion = hdrVer;
          versionRef.current = hdrVer;
        }
        set({ data: r.data, loading: false, error: null });
      })
      .catch((e) => alive && set({ data: null, loading: false, error: e.response?.status === 404 ? 'notfound' : 'error' }));

    const onUpdated = () => {
      if (alive) fetchNow(true);
    };

    const onFocusOrVisible = async () => {
      if (!alive || document.visibilityState === 'hidden') return;
      try {
        const vRes = await api.get('/public/version');
        const serverVer = Number(vRes.data?.contentVersion || 0);
        if (serverVer && versionRef.current && serverVer !== versionRef.current) {
          lastKnownVersion = serverVer;
          versionRef.current = serverVer;
          fetchNow(true);
        }
      } catch {
        // ignore transient network glitches on focus check
      }
    };

    window.addEventListener('cms:updated', onUpdated);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      alive = false;
      window.removeEventListener('cms:updated', onUpdated);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, fetchNow, ...deps]);

  return { ...state, refetch: () => fetchNow(false) };
}

export function usePageMeta(title, description) {
  useEffect(() => {
    if (title) document.title = title;
    if (description) {
      let m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
      m.content = description;
    }
  }, [title, description]);
}
