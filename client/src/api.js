import axios from 'axios';

const resolveBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  if (typeof window !== 'undefined') {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return '/api';
  }
  return 'https://cleaning-service-api-29vb.onrender.com/api';
};

export const api = axios.create({ baseURL: resolveBaseUrl(), timeout: 60000 });

// Auth session token only (never stores website content locally)
export const getToken = () => { try { return sessionStorage.getItem('adm_token'); } catch { return null; } };
export const setToken = (t) => { try { t ? sessionStorage.setItem('adm_token', t) : sessionStorage.removeItem('adm_token'); } catch { /* ignore */ } };

export const emitContentUpdated = () => {
  try {
    window.dispatchEvent(new CustomEvent('cms:updated'));
  } catch { /* ignore */ }
};

api.interceptors.request.use((c) => {
  const t = getToken();
  if (t && c.url.startsWith('/admin')) {
    c.headers.Authorization = `Bearer ${t}`;
  }
  // Ensure browsers & CDNs never return stale GET responses on public or admin CMS endpoints
  if ((c.method || 'get').toLowerCase() === 'get' && (c.url.startsWith('/public') || c.url.startsWith('/admin'))) {
    c.params = { ...(c.params || {}), _ts: Date.now() };
  }
  return c;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && location.pathname.startsWith('/admin') && !location.pathname.endsWith('/login')) {
      setToken(null);
      location.href = '/admin/login';
    }
    return Promise.reject(e);
  }
);
