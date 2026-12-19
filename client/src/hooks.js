import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from './api.js';

let lastKnownVersion = null;
const DEFAULT_SITE_URL = 'https://www.riteshcleaningservice.in';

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
        // ignore transient network check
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

function setMetaTag(attr, key, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function absUrl(val, origin) {
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  return `${origin}${val.startsWith('/') ? '' : '/'}${val}`;
}

function normalizeCanonical(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : '/';
    return `${u.origin}${path}`;
  } catch {
    return url;
  }
}

export function usePageMeta(title, description, opts = {}) {
  const {
    canonical,
    noindex = false,
    ogTitle,
    ogDescription,
    ogImage,
    ogType = 'website',
    keywords = '',
    publishedAt,
    updatedAt,
    schemas = [],
  } = opts || {};

  useEffect(() => {
    const origin = (typeof window !== 'undefined' && window.location.origin) ? window.location.origin : DEFAULT_SITE_URL;
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
    const resolvedCanonical = normalizeCanonical(canonical || `${origin}${pathname}`);
    const resolvedTitle = title || 'Ritesh Cleaning Service | Chandigarh Tricity';
    const resolvedDesc = description || '';
    const resolvedOgImg = absUrl(ogImage || '/images/hero-home.jpg', origin);

    document.title = resolvedTitle;
    if (resolvedDesc) setMetaTag('name', 'description', resolvedDesc);
    if (keywords) setMetaTag('name', 'keywords', keywords);
    setMetaTag(
      'name',
      'robots',
      noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'
    );

    const existingCan = document.querySelector('link[rel="canonical"]');
    if (noindex) {
      if (existingCan) existingCan.remove();
    } else {
      const canLink = existingCan || document.createElement('link');
      canLink.rel = 'canonical';
      canLink.href = resolvedCanonical;
      if (!existingCan) document.head.appendChild(canLink);
    }

    setMetaTag('property', 'og:locale', 'en_IN');
    setMetaTag('property', 'og:site_name', 'Ritesh Cleaning Service');
    setMetaTag('property', 'og:title', ogTitle || resolvedTitle);
    if (ogDescription || resolvedDesc) setMetaTag('property', 'og:description', ogDescription || resolvedDesc);
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:url', resolvedCanonical);
    if (resolvedOgImg) setMetaTag('property', 'og:image', resolvedOgImg);
    if (ogType === 'article' && publishedAt) setMetaTag('property', 'article:published_time', new Date(publishedAt).toISOString());
    if (ogType === 'article' && (updatedAt || publishedAt)) setMetaTag('property', 'article:modified_time', new Date(updatedAt || publishedAt).toISOString());

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:url', resolvedCanonical);
    setMetaTag('name', 'twitter:title', ogTitle || resolvedTitle);
    if (ogDescription || resolvedDesc) setMetaTag('name', 'twitter:description', ogDescription || resolvedDesc);
    if (resolvedOgImg) setMetaTag('name', 'twitter:image', resolvedOgImg);

    document.querySelectorAll('script[data-dynamic-schema="true"]').forEach((s) => s.remove());
    const validSchemas = (Array.isArray(schemas) ? schemas : []).filter(Boolean);
    for (const schema of validSchemas) {
      const sc = document.createElement('script');
      sc.type = 'application/ld+json';
      sc.dataset.dynamicSchema = 'true';
      sc.textContent = JSON.stringify(schema);
      document.head.appendChild(sc);
    }
  }, [title, description, canonical, noindex, ogTitle, ogDescription, ogImage, ogType, keywords, publishedAt, updatedAt, JSON.stringify(schemas)]);
}
