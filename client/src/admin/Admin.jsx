import { useEffect, useState, useCallback } from 'react';
import { Link, NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Globe,
  RefreshCw,
  X,
  Cloud,
  HardDrive,
  Copy,
  Check
} from 'lucide-react';
import { api, getToken, setToken, emitContentUpdated } from '../api.js';
import { resolveImageUrl, FALLBACK_IMAGE } from '../config/images.js';
import { defaultHomeContent, defaultAboutContent } from '../data.js';

const csv = (v) => (Array.isArray(v) ? v.join(', ') : v || '');
const lines = (v) => (Array.isArray(v) ? v.join('\n') : v || '');
const faqText = (v) => (v || []).map((f) => `${f.q} || ${f.a}`).join('\n');
const parseFaq = (t) => t.split('\n').map((l) => l.split('||').map((x) => x.trim())).filter((x) => x[0] && x[1]).map(([q, a]) => ({ q, a }));
const dateIn = (v) => (v ? String(v).slice(0, 10) : '');

const MEDIA_SECTIONS = ['general', 'hero', 'services', 'gallery', 'about', 'areas', 'blog', 'branding', 'transformations'];
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

const SEO = [
  ['metaTitle', 'Meta title (aim ≲ 60 chars)'], ['metaDescription', 'Meta description (aim ≲ 160 chars)', 'area'],
  ['canonicalUrl', 'Canonical URL (leave blank for default)'], ['noindex', 'Noindex (hide from search & sitemap)', 'check'],
  ['focusKeyword', 'Primary keyword / intent'],
];
const STATUS = ['draft', 'published', 'archived'];
const CONTENT_RESOURCES = ['services', 'areas', 'blog', 'testimonials', 'gallery'];

const RES = {
  services: {
    title: 'Services',
    cols: ['name', 'priceNote', 'status', 'category', 'sortOrder'],
    fields: [
      ['name', 'Service Name'], ['slug', 'Slug (blank = auto from name)'],
      ['category', 'Category', 'select', ['residential', 'commercial', 'specialist']],
      ['status', 'Publish Status', 'select', STATUS],
      ['sortOrder', 'Display Order (lower shows first)', 'number'],
      ['priceNote', 'Pricing / Quotation Label (e.g. From $120 / visit)'],
      ['summary', 'Short Card Description'],
      ['content', 'Full Service Description (blank line = new paragraph)', 'area'],
      ['heroImage', 'Service Image', 'image', 'services'],
      ['heroImageAlt', 'Image Alt Text (describe the photo for SEO & accessibility)'],
      ['inclusions', 'Service Features / Inclusions (one per line)', 'lines'],
      ['suitableFor', 'Suitable For (one per line)', 'lines'],
      ['process', 'Step-by-Step Process (one per line)', 'lines'],
      ['safetyNotes', 'Safety & Environmental Notes', 'area'],
      ['faqs', 'FAQs (question || answer, one per line)', 'faq'],
      ['relatedServices', 'Related service slugs (comma separated)', 'csv'],
      ['areas', 'Area slugs (comma separated)', 'csv'],
      ...SEO
    ]
  },
  areas: {
    title: 'Service areas',
    cols: ['name', 'status', 'sortOrder'],
    fields: [
      ['name', 'Area name'], ['slug', 'Slug'], ['status', 'Status', 'select', STATUS], ['sortOrder', 'Sort order', 'number'], ['intro', 'Intro'],
      ['localContent', 'Genuine local content (unique per area)', 'area'], ['coverageNote', 'Real coverage / travel limits', 'area'],
      ['heroImage', 'Image', 'image', 'areas'], ['heroImageAlt', 'Image alt text'], ['services', 'Service slugs available here (comma separated)', 'csv'],
      ['nearbyAreas', 'Nearby area slugs (comma separated)', 'csv'], ['faqs', 'FAQs (question || answer)', 'faq'], ...SEO
    ]
  },
  blog: {
    title: 'Blog',
    cols: ['title', 'status'],
    fields: [
      ['title', 'Title'], ['slug', 'Slug'], ['status', 'Status', 'select', STATUS], ['author', 'Author'], ['publishedAt', 'Publish date (future = scheduled)', 'date'],
      ['excerpt', 'Excerpt'], ['content', 'Content', 'area'], ['heroImage', 'Image', 'image', 'blog'], ['heroImageAlt', 'Image alt text'],
      ['relatedServices', 'Related service slugs (comma separated)', 'csv'], ...SEO
    ]
  },
  testimonials: {
    title: 'Testimonials',
    cols: ['name', 'location', 'status', 'consentGiven'],
    fields: [
      ['name', 'Customer name'], ['location', 'Location'], ['text', 'Review text (genuine only)', 'area'], ['source', 'Source (e.g. Google)'],
      ['consentGiven', 'Customer consented to publishing', 'check'], ['status', 'Status', 'select', STATUS]
    ]
  },
  gallery: {
    title: 'Gallery',
    cols: ['caption', 'serviceSlug', 'status'],
    fields: [
      ['image', 'Image', 'image', 'gallery'], ['alt', 'Alt text (required)'], ['caption', 'Caption'],
      ['serviceSlug', 'Service slug (e.g. home-cleaning, deep-cleaning, window-glass-cleaning)'], ['areaSlug', 'Area slug'],
      ['status', 'Status', 'select', STATUS]
    ]
  },
  backlinks: {
    title: 'Backlink prospects',
    cols: ['website', 'status', 'followUpDate'],
    fields: [
      ['website', 'Website'], ['contactUrl', 'Contact page URL'], ['category', 'Category', 'select', ['association', 'directory', 'property-mgmt', 'real-estate', 'facility-mgmt', 'contractor', 'hospitality', 'supplier', 'publication', 'sponsorship', 'other']],
      ['relevance', 'Why relevant'], ['opportunity', 'Opportunity'], ['valueOffered', 'Value we offer'],
      ['status', 'Status', 'select', ['identified', 'contacted', 'replied', 'agreed', 'live-unverified', 'verified-live', 'lost', 'declined']],
      ['followUpDate', 'Follow-up date', 'date'], ['linkUrl', 'Live link URL (required to verify)'], ['referralNote', 'Referral traffic note'], ['notes', 'Notes', 'area']
    ]
  },
  citations: {
    title: 'Citations',
    cols: ['directory', 'status'],
    fields: [
      ['directory', 'Directory'], ['url', 'Listing URL'], ['nameUsed', 'Name used'], ['phoneUsed', 'Phone used'], ['addressUsed', 'Address used'], ['websiteUsed', 'Website used'],
      ['status', 'Status', 'select', ['planned', 'submitted', 'verified-live', 'needs-fix', 'rejected']], ['notes', 'Notes', 'area']
    ]
  },
  outreach: {
    title: 'Outreach log',
    cols: ['channel', 'summary'],
    fields: [['channel', 'Channel', 'select', ['email', 'phone', 'in-person', 'form', 'social']], ['summary', 'What was sent / discussed', 'area'], ['outcome', 'Outcome']]
  },
  seotasks: {
    title: 'Keyword map & SEO tasks',
    cols: ['title', 'primaryKeyword', 'done'],
    fields: [
      ['title', 'Task'], ['pageType', 'Page type'], ['pageSlug', 'Page slug'], ['primaryKeyword', 'Primary keyword'], ['secondaryKeywords', 'Secondary keywords (comma separated)', 'csv'],
      ['intent', 'Intent', 'select', ['commercial', 'local', 'informational', 'navigational']], ['done', 'Done', 'check'], ['notes', 'Notes', 'area']
    ]
  },
  redirects: {
    title: 'Redirects (301)',
    cols: ['from', 'to'],
    fields: [['from', 'From path (e.g. /old-page)'], ['to', 'To path or URL'], ['code', 'Code', 'number']]
  }
};

// -------------------------------------------------------------
// REUSABLE IMAGE PICKER + UPLOADER + MEDIA LIBRARY MODAL
// -------------------------------------------------------------
function MediaPickerModal({ open, onClose, onSelect }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get('/admin/media')
      .then((r) => setItems(r.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;
  const visible = filter === 'all' ? items : items.filter((x) => x.section === filter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-navy-900">Choose from Media Library</h3>
            <p className="text-xs text-slate-500">Select any previously uploaded image across devices</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          {['all', ...MEDIA_SECTIONS].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setFilter(sec)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                filter === sec ? 'bg-brand text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading media assets...</p>
          ) : visible.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No uploaded images in this category yet. Use the Upload button on the form or open Media Library.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {visible.map((asset) => (
                <button
                  key={asset._id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left hover:border-brand hover:shadow-md transition"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <img
                      src={resolveImageUrl(asset.url)}
                      alt={asset.alt || asset.title}
                      onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-xs font-semibold text-navy-900">{asset.title || 'Untitled'}</p>
                    <p className="truncate text-[10px] text-slate-500 capitalize">{asset.section} · {asset.provider}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ImagePickerField({ label, value, onChange, section = 'general', onAltSuggest }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');

    if (!ALLOWED_MIME.includes(file.type)) {
      setErr('Please choose a JPEG, PNG, WebP, or AVIF image.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErr('Image is too large. Maximum allowed size is 8 MB.');
      return;
    }

    setUploading(true);
    setProgress(5);
    const fd = new FormData();
    fd.append('image', file);
    fd.append('section', section || 'general');
    fd.append('title', file.name.replace(/\.[^.]+$/, ''));

    try {
      const r = await api.post('/admin/upload', fd, {
        onUploadProgress: (ev) => {
          if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      });
      onChange(r.data.url);
      if (onAltSuggest && r.data.asset?.alt) onAltSuggest(r.data.asset.alt);
    } catch (er) {
      setErr(er.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setProgress(0);
      e.target.value = '';
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-navy-900">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Remove image
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        {value ? (
          <div className="h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <img
              src={resolveImageUrl(value)}
              alt="Preview"
              onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-20 w-32 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-xs text-slate-400">
            No image
          </div>
        )}

        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap gap-2">
            <label className="btn btn-primary !py-1.5 !px-3 text-xs cursor-pointer inline-flex items-center gap-1.5">
              <Upload size={14} /> {uploading ? `Uploading ${progress}%` : 'Upload from Device'}
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp,image/avif"
                aria-label={label}
                disabled={uploading}
                onChange={handleFileChange}
              />
            </label>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn btn-ghost !py-1.5 !px-3 text-xs inline-flex items-center gap-1.5 bg-white"
            >
              <ImageIcon size={14} /> Choose from Library
            </button>
          </div>

          <input
            className="input !py-1.5 text-xs bg-white"
            placeholder="/images/service-home.jpg or https://res.cloudinary.com/..."
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </div>

      {uploading && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-brand transition-all duration-150" style={{ width: `${progress}%` }} />
        </div>
      )}
      {err && <p className="text-xs font-medium text-red-600">{err}</p>}

      <MediaPickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSelect={(asset) => {
          onChange(asset.url);
          if (onAltSuggest && asset.alt) onAltSuggest(asset.alt);
        }}
      />
    </div>
  );
}

// -------------------------------------------------------------
// LOGIN & LAYOUT
// -------------------------------------------------------------
export function Login() {
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function go(e) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const r = await api.post('/auth/login', f);
      setToken(r.data.token);
      nav('/admin');
    } catch (error) {
      if (!error.response) {
        setErr('Unable to reach server (network or CORS error). Please check your connection or try again.');
      } else if (error.response.status === 429) {
        setErr('Too many sign-in attempts. Please wait a few minutes and try again.');
      } else {
        setErr(error.response?.data?.error || 'Invalid email or password');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-50 p-4">
      <div className="w-full max-w-sm mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-brand transition-colors bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-sm"
        >
          <ArrowLeft size={14} /> Back to Website
        </Link>
      </div>

      <form onSubmit={go} className="card w-full max-w-sm space-y-4 shadow-xl border border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-navy-900">Admin sign in</h1>
          <p className="text-xs text-slate-500">Sign in to manage website content across all devices</p>
        </div>

        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            className="input mt-1 w-full"
            type="email"
            autoComplete="username"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            placeholder="admin@example.com"
            required
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Password
          <div className="relative mt-1">
            <input
              className="input w-full pr-10"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })}
              placeholder="••••••••••••"
              required
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
              aria-label={showPass ? 'Hide password' : 'Show password'}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {err && <p role="alert" className="text-sm font-medium text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">{err}</p>}

        <button type="submit" disabled={loading} className="btn btn-primary w-full !py-2.5">
          {loading ? 'Verifying...' : 'Sign in'}
        </button>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Need help?</span>
          <Link to="/" className="text-brand hover:underline">Return to Home</Link>
        </div>
      </form>
    </div>
  );
}

const menu = [
  ['', 'Dashboard'],
  ['sections', 'Homepage & About CMS'],
  ['media', 'Media Library'],
  ['services', 'Services'],
  ['gallery', 'Gallery'],
  ['testimonials', 'Testimonials'],
  ['areas', 'Service areas'],
  ['blog', 'Blog'],
  ['enquiries', 'Enquiries'],
  ['settings', 'Site Settings'],
  ['seo', 'SEO audit'],
  ['seotasks', 'Keyword map'],
  ['redirects', 'Redirects'],
  ['backlinks', 'Backlinks'],
  ['citations', 'Citations'],
  ['outreach', 'Outreach']
];

export function AdminLayout() {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (!getToken()) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <div className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white md:hidden sticky top-0 z-30 shadow">
        <span className="font-bold flex items-center gap-2">
          <Globe size={18} className="text-brand-100" /> CMS Admin
        </span>
        <button className="rounded-lg border border-white/30 px-3 py-1.5 text-xs font-semibold" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <aside className={`${open ? 'block' : 'hidden'} w-full bg-navy-900 p-4 text-sm text-slate-200 md:block md:w-60 md:shrink-0`}>
        <div className="mb-4 hidden md:block">
          <p className="text-lg font-bold text-white">SparkleClean CMS</p>
          <p className="text-[11px] text-slate-400">Live synchronized across all devices</p>
        </div>
        <nav aria-label="Admin" className="space-y-1">
          {menu.map(([to, l]) => (
            <NavLink
              key={to}
              end={to === ''}
              to={`/admin/${to}`}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-lg px-3 py-2 transition ${isActive ? 'bg-brand text-white font-semibold' : 'hover:bg-white/10 text-slate-200'}`}
            >
              {l}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 pt-4 border-t border-white/10 space-y-2">
          <Link to="/" className="block px-3 text-xs text-brand-100 hover:underline">← View public website</Link>
          <button className="block px-3 text-xs text-slate-400 hover:text-white underline" onClick={() => { setToken(null); nav('/admin/login'); }}>Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8"><Outlet /></main>
    </div>
  );
}

// -------------------------------------------------------------
// DASHBOARD & SEO AUDIT
// -------------------------------------------------------------
export function Dashboard() {
  const [d, setD] = useState(null);
  const [a, setA] = useState(null);
  const [mediaStatus, setMediaStatus] = useState(null);

  useEffect(() => {
    api.get('/admin/dashboard').then((r) => setD(r.data));
    api.get('/admin/seo-audit').then((r) => setA(r.data));
    api.get('/admin/media/status').then((r) => setMediaStatus(r.data)).catch(() => {});
  }, []);

  if (!d) return <p>Loading…</p>;
  const cnt = (arr, k) => arr.find((x) => x._id === k)?.n || 0;
  const Tile = ({ t, v, to }) => (
    <Link to={to} className="card block hover:border-brand transition">
      <p className="text-sm text-slate-500">{t}</p>
      <p className="mt-1 text-3xl font-bold text-navy-900">{v}</p>
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Central MongoDB CMS — changes published here appear immediately on mobile, tablet, and desktop visitors.</p>
        </div>
        {mediaStatus && (
          <div className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
            mediaStatus.configured ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}>
            {mediaStatus.configured ? <Cloud size={15} /> : <HardDrive size={15} />}
            Image Storage: {mediaStatus.configured ? 'Cloudinary Cloud Active' : 'Local Server Fallback'}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile t="New enquiries" v={d.enquiries.new} to="/admin/enquiries" />
        <Tile t="All enquiries" v={d.enquiries.total} to="/admin/enquiries" />
        <Tile t="Published services" v={cnt(d.services, 'published')} to="/admin/services" />
        <Tile t="Draft services" v={cnt(d.services, 'draft')} to="/admin/services" />
        <Tile t="Published areas" v={cnt(d.areas, 'published')} to="/admin/areas" />
        <Tile t="Published posts" v={cnt(d.posts, 'published')} to="/admin/blog" />
        <Tile t="Verified backlinks" v={cnt(d.backlinks, 'verified-live')} to="/admin/backlinks" />
        <Tile t="Verified citations" v={cnt(d.citations, 'verified-live')} to="/admin/citations" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">Quick CMS Shortcuts</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link to="/admin/sections" className="rounded-xl border border-slate-200 p-3.5 hover:border-brand transition">
              <p className="font-semibold text-sm text-navy-900">Edit Hero & Sections</p>
              <p className="text-xs text-slate-500 mt-1">Hero photo, promo banner, About page & Before/After photos</p>
            </Link>
            <Link to="/admin/media" className="rounded-xl border border-slate-200 p-3.5 hover:border-brand transition">
              <p className="font-semibold text-sm text-navy-900">Upload & Manage Images</p>
              <p className="text-xs text-slate-500 mt-1">Upload from phone/PC, inspect usage & delete unused files</p>
            </Link>
            <Link to="/admin/services" className="rounded-xl border border-slate-200 p-3.5 hover:border-brand transition">
              <p className="font-semibold text-sm text-navy-900">Manage Cleaning Services</p>
              <p className="text-xs text-slate-500 mt-1">Add/edit/reorder services, prices, features & photos</p>
            </Link>
            <Link to="/admin/settings" className="rounded-xl border border-slate-200 p-3.5 hover:border-brand transition">
              <p className="font-semibold text-sm text-navy-900">Business & Footer Info</p>
              <p className="text-xs text-slate-500 mt-1">Logo, favicon, phone, WhatsApp, email, address & SEO</p>
            </Link>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">SEO Issues {a && `(${a.issueCount})`}</h2>
          {a && (
            <ul className="mt-3 max-h-52 space-y-1 overflow-auto text-sm">
              {a.issues.slice(0, 12).map((i, n) => <li key={n}><code>{i.path}</code>: {i.issue}</li>)}
              {!a.issues.length && <li className="text-emerald-700 font-medium">No issues found in {a.checkedPages} published pages.</li>}
            </ul>
          )}
          <Link to="/admin/seo" className="mt-3 inline-block text-sm text-brand font-semibold">Full audit →</Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">Enquiries by service</h2>
          <ul className="mt-3 text-sm space-y-1">
            {d.byService.map((b) => <li key={b._id}>{b._id}: {b.n}</li>)}
            {!d.byService.length && <li className="text-slate-500">No data yet.</li>}
          </ul>
        </div>
        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">Recent admin activity</h2>
          <ul className="mt-3 text-sm space-y-1 max-h-52 overflow-auto">
            {d.recent.map((r) => <li key={r._id}>{r.user} · {r.action} · {r.entity}</li>)}
            {!d.recent.length && <li className="text-slate-500">None yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function SeoAudit() {
  const [a, setA] = useState(null);
  useEffect(() => { api.get('/admin/seo-audit').then((r) => setA(r.data)); }, []);
  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">SEO audit</h1>
      <p className="mt-1 text-sm text-slate-500">Checks stored content: missing/duplicate/long metadata, missing alt text, noindex, broken internal references, weak linking, redirect chains.</p>
      {!a ? <p className="mt-4">Running…</p> : (
        <>
          <p className="mt-4 font-semibold">{a.checkedPages} published pages checked · {a.issueCount} issues</p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b bg-slate-50"><th className="p-2.5">Page</th><th className="p-2.5">Issue</th></tr></thead>
              <tbody>{a.issues.map((i, n) => <tr key={n} className="border-b"><td className="p-2.5"><code>{i.path}</code></td><td className="p-2.5">{i.issue}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// FORM FIELD & RESOURCE CRUD
// -------------------------------------------------------------
function Field({ def, value, onChange }) {
  const [key, label, type = 'text', opts] = def;
  const base = 'input mt-1';
  let el;
  if (type === 'area') el = <textarea className={base} rows={5} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
  else if (type === 'select') el = <select className={base} value={value || opts[0]} onChange={(e) => onChange(e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select>;
  else if (type === 'check') return <label className="flex items-center gap-2 text-sm font-medium pt-1"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
  else if (type === 'number') el = <input className={base} type="number" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} />;
  else if (type === 'date') el = <input className={base} type="date" value={dateIn(value)} onChange={(e) => onChange(e.target.value || null)} />;
  else if (type === 'lines') el = <textarea className={base} rows={4} defaultValue={lines(value)} onBlur={(e) => onChange(e.target.value.split('\n').map((x) => x.trim()).filter(Boolean))} />;
  else if (type === 'csv') el = <input className={base} defaultValue={csv(value)} onBlur={(e) => onChange(e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} />;
  else if (type === 'faq') el = <textarea className={base} rows={5} defaultValue={faqText(value)} onBlur={(e) => onChange(parseFaq(e.target.value))} />;
  else if (type === 'image') {
    return <ImagePickerField label={label} value={value} onChange={onChange} section={opts || 'general'} />;
  } else el = <input className={base} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
  return <label className="block text-sm font-medium text-navy-900">{label}{el}</label>;
}

export function Resource({ name }) {
  const cfg = RES[name];
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const isContent = CONTENT_RESOURCES.includes(name);

  const load = useCallback(() => api.get(`/admin/${name}`).then((r) => setRows(r.data)), [name]);
  useEffect(() => { setEdit(null); setMsg(null); load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const { _id, ...body } = edit;
      if (_id) await api.put(`/admin/${name}/${_id}`, body);
      else await api.post(`/admin/${name}`, body);
      setEdit(null);
      setMsg({ type: 'ok', text: 'Saved and synchronized to live database.' });
      emitContentUpdated();
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Save failed. Check required fields.' });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(r) {
    const nextStatus = r.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/admin/${name}/${r._id}`, { status: nextStatus });
      emitContentUpdated();
      setMsg({ type: 'ok', text: `Status updated to "${nextStatus}".` });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Could not update status.' });
    }
  }

  async function del(r, permanent = false) {
    const promptText = permanent
      ? 'Permanently delete this item from the database? This cannot be undone.'
      : 'Archive this item? (It will be hidden from public visitors until republished.)';
    if (!confirm(promptText)) return;
    try {
      await api.delete(`/admin/${name}/${r._id}${permanent ? '?permanent=true' : ''}`);
      emitContentUpdated();
      setMsg({ type: 'ok', text: permanent ? 'Permanently deleted.' : 'Item archived.' });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Delete failed (admin role required).' });
    }
  }

  if (edit) {
    return (
      <form onSubmit={save} className="max-w-3xl space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-navy-900">{edit._id ? 'Edit' : 'New'} — {cfg.title}</h1>
          <button type="button" className="btn btn-ghost text-xs" onClick={() => setEdit(null)}>Cancel</button>
        </div>
        {cfg.fields.map((d) => (
          <Field
            key={d[0] + (edit._id || 'new')}
            def={d}
            value={edit[d[0]]}
            onChange={(v) => setEdit((x) => ({ ...x, [d[0]]: v }))}
          />
        ))}
        {msg && (
          <p role="alert" className={`rounded-xl p-3 text-sm font-medium ${msg.type === 'err' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {msg.text}
          </p>
        )}
        <div className="flex gap-3 pt-2">
          <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save & Sync'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{cfg.title}</h1>
          <p className="text-xs text-slate-500 mt-0.5">Changes saved here reflect immediately on all visitor devices.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEdit(isContent ? { status: 'published', sortOrder: rows.length + 1 } : {})}>
          + Add New
        </button>
      </div>

      {msg && (
        <div role="status" className={`mt-3 rounded-xl px-4 py-2.5 text-sm font-medium flex items-center gap-2 ${
          msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-slate-600">
              {isContent && <th className="p-3 w-16">Img</th>}
              {cfg.cols.map((c) => <th key={c} className="p-3 capitalize font-semibold">{c}</th>)}
              <th className="p-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const thumb = r.heroImage || r.image;
              return (
                <tr key={r._id} className="border-b last:border-0 hover:bg-slate-50/70">
                  {isContent && (
                    <td className="p-2.5">
                      {thumb ? (
                        <img
                          src={resolveImageUrl(thumb)}
                          alt=""
                          onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                          className="h-10 w-14 rounded object-cover border border-slate-200"
                        />
                      ) : (
                        <span className="inline-block h-10 w-14 rounded bg-slate-100 border border-slate-200" />
                      )}
                    </td>
                  )}
                  {cfg.cols.map((c) => (
                    <td key={c} className="p-3">
                      {c === 'status' ? (
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          r.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : r.status === 'draft'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                        }`}>
                          {r.status}
                        </span>
                      ) : typeof r[c] === 'boolean' ? (r[c] ? 'yes' : 'no') : (c.toLowerCase().includes('date') && r[c] ? dateIn(r[c]) : String(r[c] ?? ''))}
                    </td>
                  ))}
                  <td className="whitespace-nowrap p-3 text-right space-x-3">
                    {isContent && (
                      <button
                        type="button"
                        onClick={() => togglePublish(r)}
                        className="text-xs font-semibold text-slate-600 hover:text-brand underline"
                      >
                        {r.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                    )}
                    <button type="button" className="text-brand font-semibold hover:underline" onClick={() => setEdit(r)}>Edit</button>
                    {isContent ? (
                      <>
                        <button type="button" className="text-amber-600 hover:underline" onClick={() => del(r, false)}>Archive</button>
                        <button type="button" className="text-red-600 hover:underline" onClick={() => del(r, true)}>Delete</button>
                      </>
                    ) : (
                      <button type="button" className="text-red-600 hover:underline" onClick={() => del(r, true)}>Delete</button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr><td className="p-6 text-slate-500 text-center" colSpan={cfg.cols.length + (isContent ? 2 : 1)}>Nothing here yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// ENQUIRIES
// -------------------------------------------------------------
export function Enquiries() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState('');

  const load = useCallback(() => api.get('/admin/enquiries', { params: { q, status } }).then((r) => setRows(r.data)), [q, status]);
  useEffect(() => { load(); }, [load]);
  const upd = async (id, body) => { const r = await api.patch(`/admin/enquiries/${id}`, body); setRows((x) => x.map((y) => (y._id === id ? r.data : y))); setNote(''); };
  async function exportCsv() {
    try { const r = await api.get('/admin/enquiries-export.csv', { responseType: 'blob' }); const a = document.createElement('a'); a.href = URL.createObjectURL(r.data); a.download = 'enquiries.csv'; a.click(); } catch { alert('Export requires admin role'); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold text-navy-900">Enquiries & bookings</h1><button className="btn btn-ghost" onClick={exportCsv}>Export CSV (admin)</button></div>
      <div className="mt-4 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input max-w-[180px]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
          <option value="">All statuses</option>
          {['new', 'contacted', 'quoted', 'won', 'lost', 'spam'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <div key={r._id} className="card !p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <button className="text-left" onClick={() => setOpen(open === r._id ? null : r._id)}>
                <p className="font-semibold text-navy-900">{r.name} <span className="text-xs font-normal text-slate-500">· {r.type} · {new Date(r.createdAt).toLocaleString('en-IN')}</span></p>
                <p className="text-sm">{r.phone}{r.email && ` · ${r.email}`}{r.serviceSlug && ` · ${r.serviceSlug}`}</p>
              </button>
              <select className="input !w-auto !py-1" value={r.status} onChange={(e) => upd(r._id, { status: e.target.value })} aria-label="Update status">
                {['new', 'contacted', 'quoted', 'won', 'lost', 'spam'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            {open === r._id && (
              <div className="mt-3 border-t pt-3 text-sm">
                <p className="whitespace-pre-wrap">{r.message || 'No message.'}</p>
                {r.preferredDate && <p className="mt-1">Preferred date: {r.preferredDate}</p>}
                <ul className="mt-3 space-y-1">{r.notes?.map((n, i) => <li key={i} className="rounded bg-slate-50 p-2">{n.text} <span className="text-xs text-slate-500">— {n.by}</span></li>)}</ul>
                <div className="mt-2 flex gap-2"><input className="input" placeholder="Internal note" value={note} onChange={(e) => setNote(e.target.value)} /><button className="btn btn-primary" onClick={() => note && upd(r._id, { note })}>Add</button></div>
              </div>
            )}
          </div>
        ))}
        {!rows.length && <p className="text-slate-500">No enquiries found.</p>}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// HOMEPAGE & ABOUT SECTIONS CMS
// -------------------------------------------------------------
export function SectionsEditor() {
  const [settings, setSettings] = useState(null);
  const [tab, setTab] = useState('hero');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get('/admin/settings').then((r) => {
      const data = r.data || {};
      setSettings({
        ...data,
        homeContent: { ...defaultHomeContent, ...(data.homeContent || {}) },
        aboutContent: { ...defaultAboutContent, ...(data.aboutContent || {}) }
      });
    });
  }, []);

  if (!settings) return <p>Loading homepage & section configuration…</p>;

  const hc = settings.homeContent || defaultHomeContent;
  const ab = settings.aboutContent || defaultAboutContent;
  const setHomeField = (key, val) => setSettings((s) => ({ ...s, homeContent: { ...(s.homeContent || {}), [key]: val } }));
  const setPromoField = (key, val) => setHomeField('promoBanner', { ...(hc.promoBanner || {}), [key]: val });
  const setCommField = (key, val) => setHomeField('commercialSection', { ...(hc.commercialSection || {}), [key]: val });
  const setAboutField = (key, val) => setSettings((s) => ({ ...s, aboutContent: { ...(s.aboutContent || {}), [key]: val } }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await api.put('/admin/settings', {
        homeContent: settings.homeContent,
        aboutContent: settings.aboutContent
      });
      setSettings(r.data);
      emitContentUpdated();
      setMsg({ type: 'ok', text: `Saved! Content version #${r.data.contentVersion || ''} is live across all devices.` });
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Could not save sections.' });
    } finally {
      setSaving(false);
    }
  }

  const tabs = [
    ['hero', 'Hero & Promo Banner'],
    ['transforms', 'Before & After Showcase'],
    ['commercial', 'Commercial & Visibility'],
    ['about', 'About Page & Equipment']
  ];

  const stats = Array.isArray(hc.stats) && hc.stats.length ? hc.stats : defaultHomeContent.stats;
  const highlights = Array.isArray(hc.heroHighlights) && hc.heroHighlights.length ? hc.heroHighlights : defaultHomeContent.heroHighlights;
  const transforms = Array.isArray(hc.transformations) && hc.transformations.length ? hc.transformations : defaultHomeContent.transformations;
  const storyParagraphs = Array.isArray(ab.storyParagraphs) && ab.storyParagraphs.length ? ab.storyParagraphs : defaultAboutContent.storyParagraphs;
  const equipmentItems = Array.isArray(ab.equipmentItems) && ab.equipmentItems.length ? ab.equipmentItems : defaultAboutContent.equipmentItems;

  return (
    <form onSubmit={save} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Homepage & About CMS</h1>
          <p className="text-xs text-slate-500 mt-0.5">Customize hero images, headings, banners, and About page photography centrally.</p>
        </div>
        <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save & Publish Changes'}</button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === id ? 'bg-brand text-white shadow' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
          msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      {tab === 'hero' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Homepage Hero Section</h2>
            <label className="block text-sm font-medium">Top Badge<input className="input mt-1" value={hc.heroBadge || ''} onChange={(e) => setHomeField('heroBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Hero Heading (H1)<input className="input mt-1" value={hc.heroHeading || ''} onChange={(e) => setHomeField('heroHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Hero Description<textarea className="input mt-1" rows={3} value={hc.heroSubheading || ''} onChange={(e) => setHomeField('heroSubheading', e.target.value)} /></label>
            <ImagePickerField label="Hero Background Image" value={hc.heroImage || ''} onChange={(v) => setHomeField('heroImage', v)} section="hero" />
            <label className="block text-sm font-medium">Hero Image Alt Text<input className="input mt-1" value={hc.heroImageAlt || ''} onChange={(e) => setHomeField('heroImageAlt', e.target.value)} /></label>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Primary CTA Text<input className="input mt-1" value={hc.heroPrimaryCtaText || ''} onChange={(e) => setHomeField('heroPrimaryCtaText', e.target.value)} /></label>
              <label className="block text-sm font-medium">Primary CTA Link<input className="input mt-1" value={hc.heroPrimaryCtaLink || ''} onChange={(e) => setHomeField('heroPrimaryCtaLink', e.target.value)} /></label>
              <label className="block text-sm font-medium">Secondary CTA Text<input className="input mt-1" value={hc.heroSecondaryCtaText || ''} onChange={(e) => setHomeField('heroSecondaryCtaText', e.target.value)} /></label>
              <label className="block text-sm font-medium">Secondary CTA Link<input className="input mt-1" value={hc.heroSecondaryCtaLink || ''} onChange={(e) => setHomeField('heroSecondaryCtaLink', e.target.value)} /></label>
            </div>

            <label className="block text-sm font-medium">
              Hero Highlights (one per line)
              <textarea
                className="input mt-1"
                rows={3}
                value={highlights.join('\n')}
                onChange={(e) => setHomeField('heroHighlights', e.target.value.split('\n').filter((x) => x.trim().length > 0))}
              />
            </label>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Trust Bar Metrics</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {stats.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50">
                  <label className="block text-xs font-semibold">Value #{idx + 1}
                    <input className="input mt-1 !py-1.5" value={item.value || ''} onChange={(e) => {
                      const next = stats.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x));
                      setHomeField('stats', next);
                    }} />
                  </label>
                  <label className="block text-xs font-semibold">Label #{idx + 1}
                    <input className="input mt-1 !py-1.5" value={item.label || ''} onChange={(e) => {
                      const next = stats.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x));
                      setHomeField('stats', next);
                    }} />
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Promotional Banner (Optional)</h2>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={!!hc.promoBanner?.enabled} onChange={(e) => setPromoField('enabled', e.target.checked)} />
                Show banner on Homepage
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.promoBanner?.badge || ''} onChange={(e) => setPromoField('badge', e.target.value)} /></label>
              <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.promoBanner?.heading || ''} onChange={(e) => setPromoField('heading', e.target.value)} /></label>
            </div>
            <label className="block text-sm font-medium">Banner Description<textarea className="input mt-1" rows={2} value={hc.promoBanner?.text || ''} onChange={(e) => setPromoField('text', e.target.value)} /></label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Button Text<input className="input mt-1" value={hc.promoBanner?.ctaText || ''} onChange={(e) => setPromoField('ctaText', e.target.value)} /></label>
              <label className="block text-sm font-medium">Button Link<input className="input mt-1" value={hc.promoBanner?.ctaLink || ''} onChange={(e) => setPromoField('ctaLink', e.target.value)} /></label>
            </div>
            <ImagePickerField label="Promo Banner Image" value={hc.promoBanner?.image || ''} onChange={(v) => setPromoField('image', v)} section="hero" />
            <label className="block text-sm font-medium">Banner Image Alt Text<input className="input mt-1" value={hc.promoBanner?.imageAlt || ''} onChange={(e) => setPromoField('imageAlt', e.target.value)} /></label>
          </div>
        </div>
      )}

      {tab === 'transforms' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Before & After Showcase Heading</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.transformationsBadge || ''} onChange={(e) => setHomeField('transformationsBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.transformationsHeading || ''} onChange={(e) => setHomeField('transformationsHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Subheading<textarea className="input mt-1" rows={2} value={hc.transformationsSubheading || ''} onChange={(e) => setHomeField('transformationsSubheading', e.target.value)} /></label>
          </div>

          {transforms.map((t, idx) => (
            <div key={t.id || idx} className="card space-y-4">
              <h3 className="text-base font-bold text-navy-900">Case #{idx + 1}: {t.label}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">Tab Label<input className="input mt-1" value={t.label || ''} onChange={(e) => {
                  const next = transforms.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x));
                  setHomeField('transformations', next);
                }} /></label>
                <label className="block text-sm font-medium">Subtitle<input className="input mt-1" value={t.subtitle || ''} onChange={(e) => {
                  const next = transforms.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x));
                  setHomeField('transformations', next);
                }} /></label>
              </div>
              <ImagePickerField label="Showcase Image" value={t.image || ''} onChange={(v) => {
                const next = transforms.map((x, i) => (i === idx ? { ...x, image: v } : x));
                setHomeField('transformations', next);
              }} section="transformations" />
              <label className="block text-sm font-medium">Image Alt Text<input className="input mt-1" value={t.imageAlt || ''} onChange={(e) => {
                const next = transforms.map((x, i) => (i === idx ? { ...x, imageAlt: e.target.value } : x));
                setHomeField('transformations', next);
              }} /></label>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">Before Condition<textarea className="input mt-1" rows={2} value={t.beforeText || ''} onChange={(e) => {
                  const next = transforms.map((x, i) => (i === idx ? { ...x, beforeText: e.target.value } : x));
                  setHomeField('transformations', next);
                }} /></label>
                <label className="block text-sm font-medium">After Result<textarea className="input mt-1" rows={2} value={t.afterText || ''} onChange={(e) => {
                  const next = transforms.map((x, i) => (i === idx ? { ...x, afterText: e.target.value } : x));
                  setHomeField('transformations', next);
                }} /></label>
              </div>
              <label className="block text-sm font-medium">Highlight Stat Badge<input className="input mt-1" value={t.stat || ''} onChange={(e) => {
                const next = transforms.map((x, i) => (i === idx ? { ...x, stat: e.target.value } : x));
                setHomeField('transformations', next);
              }} /></label>
            </div>
          ))}
        </div>
      )}

      {tab === 'commercial' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Homepage Section Visibility Controls</h2>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={hc.showBeforeAfterOnHome !== false} onChange={(e) => setHomeField('showBeforeAfterOnHome', e.target.checked)} />
              Display Before & After Transformations section on Homepage
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={!!hc.showGalleryOnHome} onChange={(e) => setHomeField('showGalleryOnHome', e.target.checked)} />
              Display Project Gallery preview grid on Homepage (pulls from Gallery manager)
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={!!hc.showTestimonialsOnHome} onChange={(e) => setHomeField('showTestimonialsOnHome', e.target.checked)} />
              Display Published Client Testimonials on Homepage (only published + consented)
            </label>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Commercial & Office Showcase</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.commercialSection?.badge || ''} onChange={(e) => setCommField('badge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.commercialSection?.heading || ''} onChange={(e) => setCommField('heading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Description<textarea className="input mt-1" rows={3} value={hc.commercialSection?.desc || ''} onChange={(e) => setCommField('desc', e.target.value)} /></label>
            <ImagePickerField label="Commercial Facility Image" value={hc.commercialSection?.image || ''} onChange={(v) => setCommField('image', v)} section="services" />
            <label className="block text-sm font-medium">Image Alt Text<input className="input mt-1" value={hc.commercialSection?.imageAlt || ''} onChange={(e) => setCommField('imageAlt', e.target.value)} /></label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Highlight Metric<input className="input mt-1" value={hc.commercialSection?.statNumber || ''} onChange={(e) => setCommField('statNumber', e.target.value)} /></label>
              <label className="block text-sm font-medium">Metric Caption<input className="input mt-1" value={hc.commercialSection?.statLabel || ''} onChange={(e) => setCommField('statLabel', e.target.value)} /></label>
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Bottom Homepage CTA Banner</h2>
            <label className="block text-sm font-medium">CTA Heading<input className="input mt-1" value={hc.ctaBannerHeading || ''} onChange={(e) => setHomeField('ctaBannerHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">CTA Subheading<textarea className="input mt-1" rows={2} value={hc.ctaBannerSub || ''} onChange={(e) => setHomeField('ctaBannerSub', e.target.value)} /></label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Primary Button Label<input className="input mt-1" value={hc.ctaBannerPrimaryText || ''} onChange={(e) => setHomeField('ctaBannerPrimaryText', e.target.value)} /></label>
              <label className="block text-sm font-medium">Secondary Button Label<input className="input mt-1" value={hc.ctaBannerSecondaryText || ''} onChange={(e) => setHomeField('ctaBannerSecondaryText', e.target.value)} /></label>
            </div>
          </div>
        </div>
      )}

      {tab === 'about' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">About Us Header & Story</h2>
            <label className="block text-sm font-medium">Hero Badge<input className="input mt-1" value={ab.badge || ''} onChange={(e) => setAboutField('badge', e.target.value)} /></label>
            <label className="block text-sm font-medium">About Heading<input className="input mt-1" value={ab.heading || ''} onChange={(e) => setAboutField('heading', e.target.value)} /></label>
            <label className="block text-sm font-medium">About Subheading<textarea className="input mt-1" rows={2} value={ab.sub || ''} onChange={(e) => setAboutField('sub', e.target.value)} /></label>
            <label className="block text-sm font-medium">Story Section Heading<input className="input mt-1" value={ab.storyHeading || ''} onChange={(e) => setAboutField('storyHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">
              Story Paragraphs (separate paragraphs by blank line)
              <textarea
                className="input mt-1"
                rows={6}
                value={storyParagraphs.join('\n\n')}
                onChange={(e) => setAboutField('storyParagraphs', e.target.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean))}
              />
            </label>
            <ImagePickerField label="Team / Story Image" value={ab.teamImage || ''} onChange={(v) => setAboutField('teamImage', v)} section="about" />
            <label className="block text-sm font-medium">Team Image Alt Text<input className="input mt-1" value={ab.teamImageAlt || ''} onChange={(e) => setAboutField('teamImageAlt', e.target.value)} /></label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Guarantee Badge Value<input className="input mt-1" value={ab.guaranteeBadgeValue || ''} onChange={(e) => setAboutField('guaranteeBadgeValue', e.target.value)} /></label>
              <label className="block text-sm font-medium">Guarantee Badge Text<input className="input mt-1" value={ab.guaranteeBadgeText || ''} onChange={(e) => setAboutField('guaranteeBadgeText', e.target.value)} /></label>
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Equipment & Protocols Section</h2>
            <label className="block text-sm font-medium">Section Heading<input className="input mt-1" value={ab.equipmentHeading || ''} onChange={(e) => setAboutField('equipmentHeading', e.target.value)} /></label>
            <ImagePickerField label="Equipment Photo #1 (Left)" value={ab.equipmentImage1 || ''} onChange={(v) => setAboutField('equipmentImage1', v)} section="about" />
            <label className="block text-sm font-medium">Equipment Photo #1 Alt Text<input className="input mt-1" value={ab.equipmentImage1Alt || ''} onChange={(e) => setAboutField('equipmentImage1Alt', e.target.value)} /></label>
            <ImagePickerField label="Equipment Photo #2 (Right)" value={ab.equipmentImage2 || ''} onChange={(v) => setAboutField('equipmentImage2', v)} section="about" />
            <label className="block text-sm font-medium">Equipment Photo #2 Alt Text<input className="input mt-1" value={ab.equipmentImage2Alt || ''} onChange={(e) => setAboutField('equipmentImage2Alt', e.target.value)} /></label>
            <div className="space-y-3 pt-2">
              <p className="text-sm font-semibold text-navy-900">Equipment Protocol Highlights</p>
              {equipmentItems.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <input className="input !py-1.5 text-sm font-semibold" value={item.title || ''} onChange={(e) => {
                    const next = equipmentItems.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x));
                    setAboutField('equipmentItems', next);
                  }} />
                  <textarea className="input !py-1.5 text-xs" rows={2} value={item.desc || ''} onChange={(e) => {
                    const next = equipmentItems.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x));
                    setAboutField('equipmentItems', next);
                  }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save & Publish Changes'}</button>
      </div>
    </form>
  );
}

// -------------------------------------------------------------
// MEDIA LIBRARY (UPLOAD, PREVIEW, USAGE TRACKING, CLOUDINARY/FALLBACK)
// -------------------------------------------------------------
export function MediaLibrary() {
  const [assets, setAssets] = useState([]);
  const [statusInfo, setStatusInfo] = useState(null);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [uploadForm, setUploadForm] = useState({ title: '', alt: '', section: 'general' });
  const [previewUrl, setPreviewUrl] = useState('');
  const [pendingFile, setPendingFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [msg, setMsg] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [mRes, sRes] = await Promise.all([api.get('/admin/media'), api.get('/admin/media/status')]);
      setAssets(mRes.data || []);
      setStatusInfo(sRes.data || null);
    } catch {
      setMsg({ type: 'err', text: 'Failed to load Media Library.' });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function onFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    if (!ALLOWED_MIME.includes(file.type)) {
      setMsg({ type: 'err', text: 'Only JPEG, PNG, WebP, or AVIF images are allowed.' });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setMsg({ type: 'err', text: 'File exceeds 8 MB maximum upload limit.' });
      return;
    }
    setPendingFile(file);
    setUploadForm((f) => ({
      ...f,
      title: f.title || file.name.replace(/\.[^.]+$/, ''),
      alt: f.alt || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
    }));
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!pendingFile) return;
    setUploading(true);
    setProgress(5);
    setMsg(null);

    const fd = new FormData();
    fd.append('image', pendingFile);
    fd.append('title', uploadForm.title);
    fd.append('alt', uploadForm.alt);
    fd.append('section', uploadForm.section);

    try {
      await api.post('/admin/media/upload', fd, {
        onUploadProgress: (ev) => {
          if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      });
      setPendingFile(null);
      setPreviewUrl('');
      setUploadForm({ title: '', alt: '', section: uploadForm.section });
      setMsg({ type: 'ok', text: 'Image uploaded and saved to Media Library.' });
      emitContentUpdated();
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Image upload failed.' });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  async function saveMeta(id) {
    try {
      await api.put(`/admin/media/${id}`, editDraft);
      setEditingId(null);
      emitContentUpdated();
      setMsg({ type: 'ok', text: 'Image metadata updated.' });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Failed to update metadata.' });
    }
  }

  async function removeAsset(asset) {
    const inUse = Array.isArray(asset.usedIn) && asset.usedIn.length > 0;
    const confirmed = confirm(
      inUse
        ? `This image is currently used in: ${asset.usedIn.join(', ')}. Delete anyway?`
        : 'Delete this image from storage and Media Library?'
    );
    if (!confirmed) return;

    try {
      await api.delete(`/admin/media/${asset._id}${inUse ? '?force=true' : ''}`);
      emitContentUpdated();
      setMsg({ type: 'ok', text: 'Image deleted.' });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Failed to delete image.' });
    }
  }

  const filtered = sectionFilter === 'all' ? assets : assets.filter((a) => a.section === sectionFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Media & Image Library</h1>
          <p className="text-xs text-slate-500 mt-0.5">Upload images directly from laptop, tablet, or phone and assign them anywhere on the site.</p>
        </div>
        <button type="button" onClick={load} className="btn btn-ghost text-xs inline-flex items-center gap-1.5">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {statusInfo && (
        <div className={`rounded-2xl border p-4 text-xs leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          statusInfo.configured
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <div className="flex items-start gap-2.5">
            {statusInfo.configured ? <Cloud size={18} className="shrink-0 mt-0.5" /> : <HardDrive size={18} className="shrink-0 mt-0.5" />}
            <div>
              <p className="font-bold">
                {statusInfo.configured
                  ? 'Cloudinary Cloud Image Storage Active'
                  : 'Using Server Disk Fallback (/uploads) — Configure Cloudinary for Permanent Cloud Storage'}
              </p>
              {!statusInfo.configured && (
                <p className="mt-1">
                  To persist uploaded images permanently across server restarts/redeploys on Render, add{' '}
                  <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and <code>CLOUDINARY_API_SECRET</code> to your Render environment variables.
                </p>
              )}
            </div>
          </div>
          <span className="shrink-0 font-semibold">Max {statusInfo.maxFileSizeMB} MB · JPG/PNG/WebP/AVIF</span>
        </div>
      )}

      {/* Upload Box */}
      <form onSubmit={handleUpload} className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Upload New Image</h2>
        <div className="grid gap-4 md:grid-cols-12 items-start">
          <div className="md:col-span-4 space-y-3">
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center cursor-pointer hover:border-brand transition">
              <Upload size={26} className="text-brand mb-2" />
              <span className="text-xs font-bold text-navy-900">
                {pendingFile ? pendingFile.name : 'Tap or click to choose image'}
              </span>
              <span className="text-[11px] text-slate-500 mt-1">Phone camera, tablet, or desktop</span>
              <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/avif" onChange={onFileSelect} />
            </label>
            {previewUrl && (
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img src={previewUrl} alt="Upload preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          <div className="md:col-span-8 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm font-medium">
                Image Title
                <input
                  className="input mt-1"
                  placeholder="e.g. Glass Window Cleaning Team"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm((f) => ({ ...f, title: e.target.value }))}
                />
              </label>
              <label className="block text-sm font-medium">
                Website Section Tag
                <select
                  className="input mt-1 capitalize"
                  value={uploadForm.section}
                  onChange={(e) => setUploadForm((f) => ({ ...f, section: e.target.value }))}
                >
                  {MEDIA_SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium">
              Descriptive Alt Text (for SEO & Accessibility)
              <input
                className="input mt-1"
                placeholder="Describe what is shown in the photograph"
                value={uploadForm.alt}
                onChange={(e) => setUploadForm((f) => ({ ...f, alt: e.target.value }))}
              />
            </label>

            {uploading && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-brand">
                  <span>Uploading to storage...</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <div className="pt-1 flex gap-3">
              <button type="submit" disabled={!pendingFile || uploading} className="btn btn-primary disabled:opacity-50">
                {uploading ? 'Uploading…' : 'Upload & Save to Library'}
              </button>
              {pendingFile && (
                <button
                  type="button"
                  onClick={() => { setPendingFile(null); setPreviewUrl(''); }}
                  className="btn btn-ghost"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </form>

      {msg && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
          msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      {/* Filter & Grid */}
      <div className="flex flex-wrap gap-2">
        {['all', ...MEDIA_SECTIONS].map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSectionFilter(sec)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
              sectionFilter === sec ? 'bg-brand text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {sec} ({sec === 'all' ? assets.length : assets.filter((x) => x.section === sec).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12 text-sm text-slate-500">
          No images uploaded to this section yet. Upload one above or pick images when editing any service or banner.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => {
            const fullUrl = resolveImageUrl(a.url);
            const isEditing = editingId === a._id;
            return (
              <div key={a._id} className="card !p-0 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={fullUrl}
                      alt={a.alt || a.title}
                      onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-md bg-navy-900/80 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {a.section} · {a.provider}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          className="input !py-1.5 text-xs"
                          placeholder="Title"
                          value={editDraft.title || ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                        />
                        <input
                          className="input !py-1.5 text-xs"
                          placeholder="Alt text"
                          value={editDraft.alt || ''}
                          onChange={(e) => setEditDraft((d) => ({ ...d, alt: e.target.value }))}
                        />
                        <select
                          className="input !py-1.5 text-xs capitalize"
                          value={editDraft.section || 'general'}
                          onChange={(e) => setEditDraft((d) => ({ ...d, section: e.target.value }))}
                        >
                          {MEDIA_SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => saveMeta(a._id)} className="btn btn-primary !py-1 !px-3 text-xs">Save</button>
                          <button type="button" onClick={() => setEditingId(null)} className="btn btn-ghost !py-1 !px-3 text-xs">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="font-bold text-sm text-navy-900 truncate">{a.title || 'Untitled image'}</p>
                        <p className="text-xs text-slate-600 line-clamp-2">{a.alt || 'No alt text added'}</p>
                        {a.usedIn?.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {a.usedIn.map((u) => (
                              <span key={u} className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand">
                                Used: {u}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 px-4 py-2.5 bg-slate-50/70 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(a.url);
                      setCopiedId(a._id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-brand"
                  >
                    {copiedId === a._id ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    {copiedId === a._id ? 'Copied' : 'Copy URL'}
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(a._id);
                        setEditDraft({ title: a.title, alt: a.alt, section: a.section });
                      }}
                      className="font-semibold text-brand hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAsset(a)}
                      className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// SITE SETTINGS (BRANDING, CONTACT, FOOTER, SEO, SOCIAL)
// -------------------------------------------------------------
const SET = [
  ['businessName', 'Website / Business Name'],
  ['tagline', 'Tagline / Headline'],
  ['businessDescription', 'Business Description (used in Schema & About summary)', 'area'],
  ['phone', 'Phone Number'],
  ['whatsapp', 'WhatsApp Number (with country code)'],
  ['email', 'Email Address'],
  ['addressLine', 'Business Address (or Service Area label)'],
  ['serviceLocationsNote', 'Service Locations Note (shown in footer & contact page)'],
  ['openingHours', 'Opening Hours (e.g. Mon–Sun 7:00 AM – 8:00 PM)'],
  ['mapEmbedUrl', 'Google Maps Embed URL (optional)'],
  ['logo', 'Website Logo', 'image', 'branding'],
  ['logoAlt', 'Logo Alt Text'],
  ['favicon', 'Favicon Image (PNG/WebP/ICO)', 'image', 'branding'],
  ['defaultOgImage', 'Default Social Share Image', 'image', 'branding'],
  ['footerDescription', 'Footer About Paragraph', 'area'],
  ['footerBadge', 'Footer Trust Badge Text'],
  ['copyrightText', 'Footer Copyright Text (optional)'],
  ['homeMetaTitle', 'Homepage SEO Title'],
  ['homeMetaDescription', 'Homepage SEO Meta Description', 'area']
];

export function Settings() {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => { api.get('/admin/settings').then((r) => setS(r.data)); }, []);
  if (!s) return <p>Loading…</p>;

  const nest = (g, k) => (e) => setS({ ...s, [g]: { ...(s[g] || {}), [k]: e.target.value } });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await api.put('/admin/settings', s);
      setS(r.data);
      emitContentUpdated();
      setMsg({ type: 'ok', text: `Site settings saved! Version #${r.data.contentVersion || ''} synced to all devices.` });
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Save failed (admin role required).' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Site Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Logo, favicon, phone, WhatsApp, email, service locations, footer, and SEO metadata.
            {s.contentVersion ? ` · Sync v${s.contentVersion}` : ''}
          </p>
        </div>
        <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save Settings'}</button>
      </div>

      {msg && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
          msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      <div className="card space-y-4">
        {SET.map((d) => (
          <Field key={d[0]} def={d} value={s[d[0]]} onChange={(v) => setS({ ...s, [d[0]]: v })} />
        ))}
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Social Media Links</h2>
        {['facebook', 'instagram', 'linkedin', 'youtube', 'googleBusiness'].map((k) => (
          <label key={k} className="block text-sm font-medium capitalize">
            {k}
            <input className="input mt-1" value={s.social?.[k] || ''} onChange={nest('social', k)} placeholder={`https://...`} />
          </label>
        ))}
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Analytics & Search Verification</h2>
        <label className="block text-sm font-medium">GA4 measurement ID (G-XXXXXXX)<input className="input mt-1" value={s.analytics?.ga4Id || ''} onChange={nest('analytics', 'ga4Id')} /></label>
        <label className="block text-sm font-medium">Search Console verification token<input className="input mt-1" value={s.analytics?.gscVerification || ''} onChange={nest('analytics', 'gscVerification')} /></label>
      </div>

      <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save & Publish Settings'}</button>
    </form>
  );
}

export const resourceNames = Object.keys(RES);
