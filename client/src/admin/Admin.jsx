import { useEffect, useState, useCallback } from 'react';
import { Link, NavLink, Outlet, useNavigate, Navigate, Routes, Route } from 'react-router-dom';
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
  Check,
  Plus,
  Menu
} from 'lucide-react';
import { api, getToken, setToken, emitContentUpdated } from '../api.js';
import { usePageMeta } from '../hooks.js';
import { resolveImageUrl, FALLBACK_IMAGE, IMAGE_MANIFEST } from '../config/images.js';
import { defaultHomeContent, defaultAboutContent, defaultPagesContent } from '../data.js';

const csv = (v) => (Array.isArray(v) ? v.join(', ') : v || '');
const lines = (v) => (Array.isArray(v) ? v.join('\n') : v || '');
const faqText = (v) => (Array.isArray(v) ? v : []).map((f) => `${f.q} || ${f.a}`).join('\n');
const parseFaq = (t) =>
  String(t || '')
    .split('\n')
    .map((l) => l.split('||').map((x) => x.trim()))
    .filter((x) => x[0] && x[1])
    .map(([q, a]) => ({ q, a }));
const dateIn = (v) => (v ? String(v).slice(0, 10) : '');
const cleanSlug = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const MEDIA_SECTIONS = ['hero', 'services', 'gallery', 'areas', 'blog', 'about', 'brand', 'banners', 'transformations', 'other'];
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/x-icon', 'image/vnd.microsoft.icon'];

const BUILTIN_MEDIA_ASSETS = Object.entries(IMAGE_MANIFEST).map(([key, item]) => ({
  _id: `builtin-${key}`,
  title: item.alt.split(',')[0].slice(0, 80),
  alt: item.alt,
  url: item.jpg,
  section: key.startsWith('service')
    ? 'services'
    : key.startsWith('gallery')
      ? 'gallery'
      : key.startsWith('area')
        ? 'areas'
        : key.startsWith('blog')
          ? 'blog'
          : key.startsWith('transform')
            ? 'transformations'
            : key === 'heroHome'
              ? 'hero'
              : key === 'cleaningTeam' || key.startsWith('equipment')
                ? 'about'
                : 'services',
  provider: 'builtin',
  width: item.w,
  height: item.h,
  builtin: true,
}));

function normalizeSection(sec) {
  if (!sec) return 'other';
  if (sec === 'branding') return 'brand';
  if (sec === 'general') return 'other';
  return MEDIA_SECTIONS.includes(sec) ? sec : 'other';
}

// Compact Data URL encoder for direct MongoDB persistence when media binary route is unavailable
async function fileToCompressedDataUrl(file, maxDim = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(objUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('Could not read image'));
    };
    img.src = objUrl;
  });
}

// Client-side resize & compression so huge mobile camera photos always upload quickly & cleanly
async function prepareUploadFile(file) {
  if (!file) return file;
  const nameLower = (file.name || '').toLowerCase();
  if (file.type.includes('icon') || nameLower.endsWith('.ico')) return file;
  if (file.size <= 900 * 1024 && ALLOWED_MIME.includes(file.type)) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 1920;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === 'image/png' && file.size < 2 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob || (blob.size > file.size && ALLOWED_MIME.includes(file.type))) {
              resolve(file);
            } else {
              const ext = outType === 'image/png' ? '.png' : '.jpg';
              const baseName = (file.name || 'upload').replace(/\.[^.]+$/, '');
              resolve(new File([blob], `${baseName}${ext}`, { type: outType }));
            }
          },
          outType,
          0.86
        );
      } catch {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(file);
    };
    img.src = objUrl;
  });
}

const SEO = [
  ['metaTitle', 'Meta title (aim ≲ 60 chars)'],
  ['metaDescription', 'Meta description (aim ≲ 160 chars)', 'area'],
  ['focusKeyword', 'Primary focus keyword / intent'],
  ['secondaryKeywords', 'Secondary keywords (comma separated)', 'csv'],
  ['canonicalUrl', 'Canonical URL (leave blank for default)'],
  ['ogTitle', 'Open Graph / Social title (optional)'],
  ['ogDescription', 'Open Graph description (optional)', 'area'],
  ['ogImage', 'Social sharing image (optional)', 'image', 'brand'],
  ['noindex', 'Noindex (hide from search & sitemap)', 'check'],
];
const STATUS = ['draft', 'published', 'archived'];
const CONTENT_RESOURCES = ['services', 'areas', 'blog', 'testimonials', 'gallery'];

const RES = {
  services: {
    title: 'Services',
    required: ['name'],
    cols: ['name', 'priceNote', 'status', 'category', 'sortOrder'],
    fields: [
      ['name', 'Service Name *'],
      ['slug', 'Slug (auto-generated if blank)'],
      ['category', 'Category', 'select', ['residential', 'commercial', 'specialist']],
      ['status', 'Publish Status', 'select', STATUS],
      ['sortOrder', 'Display Order (0, 1, 2...)', 'number'],
      ['priceNote', 'Pricing / Quotation Label (e.g. Free custom quote)'],
      ['summary', 'Short Card Description'],
      ['content', 'Full Service Description (blank line = new paragraph)', 'area'],
      ['heroImage', 'Service Image', 'image', 'services'],
      ['heroImageAlt', 'Image Alt Text (describe the photo clearly)'],
      ['inclusions', 'Service Features / Inclusions (one per line)', 'lines'],
      ['suitableFor', 'Suitable For (one per line)', 'lines'],
      ['process', 'Step-by-Step Process (one per line)', 'lines'],
      ['safetyNotes', 'Safety & Environmental Notes', 'area'],
      ['faqs', 'FAQs (question || answer, one per line)', 'faq'],
      ['relatedServices', 'Related service slugs (comma separated)', 'csv'],
      ['areas', 'Area slugs (comma separated)', 'csv'],
      ...SEO,
    ],
  },
  areas: {
    title: 'Service areas',
    required: ['name'],
    cols: ['name', 'status', 'sortOrder'],
    fields: [
      ['name', 'Area name *'],
      ['slug', 'Slug'],
      ['status', 'Status', 'select', STATUS],
      ['sortOrder', 'Sort order', 'number'],
      ['intro', 'Intro'],
      ['localContent', 'Genuine local content (unique per area)', 'area'],
      ['coverageNote', 'Real coverage / travel limits', 'area'],
      ['heroImage', 'Image', 'image', 'areas'],
      ['heroImageAlt', 'Image alt text'],
      ['services', 'Service slugs available here (comma separated)', 'csv'],
      ['nearbyAreas', 'Nearby area slugs (comma separated)', 'csv'],
      ['faqs', 'FAQs (question || answer)', 'faq'],
      ...SEO,
    ],
  },
  blog: {
    title: 'Blog',
    required: ['title'],
    cols: ['title', 'status'],
    fields: [
      ['title', 'Title *'],
      ['slug', 'Slug'],
      ['status', 'Status', 'select', STATUS],
      ['author', 'Author'],
      ['publishedAt', 'Publish date (future = scheduled)', 'date'],
      ['excerpt', 'Excerpt'],
      ['content', 'Content', 'area'],
      ['heroImage', 'Image', 'image', 'blog'],
      ['heroImageAlt', 'Image alt text'],
      ['relatedServices', 'Related service slugs (comma separated)', 'csv'],
      ...SEO,
    ],
  },
  testimonials: {
    title: 'Testimonials',
    required: ['name', 'text'],
    cols: ['name', 'location', 'status', 'consentGiven'],
    fields: [
      ['name', 'Customer name *'],
      ['location', 'Location'],
      ['text', 'Review text (genuine only) *', 'area'],
      ['source', 'Source (e.g. Google)'],
      ['consentGiven', 'Customer consented to publishing', 'check'],
      ['status', 'Status', 'select', STATUS],
    ],
  },
  gallery: {
    title: 'Gallery',
    required: ['image', 'alt'],
    cols: ['caption', 'serviceSlug', 'status'],
    fields: [
      ['image', 'Image *', 'image', 'gallery'],
      ['alt', 'Alt text (required) *'],
      ['caption', 'Caption'],
      ['serviceSlug', 'Service slug (e.g. glass-cleaning-services, deep-cleaning, water-tank-cleaning)'],
      ['areaSlug', 'Area slug'],
      ['status', 'Status', 'select', STATUS],
    ],
  },
  backlinks: {
    title: 'Backlink prospects',
    required: ['website'],
    cols: ['website', 'status', 'followUpDate'],
    fields: [
      ['website', 'Website *'],
      ['contactUrl', 'Contact page URL'],
      ['category', 'Category', 'select', ['association', 'directory', 'property-mgmt', 'real-estate', 'facility-mgmt', 'contractor', 'hospitality', 'supplier', 'publication', 'sponsorship', 'other']],
      ['relevance', 'Why relevant'],
      ['opportunity', 'Opportunity'],
      ['valueOffered', 'Value we offer'],
      ['status', 'Status', 'select', ['identified', 'contacted', 'replied', 'agreed', 'live-unverified', 'verified-live', 'lost', 'declined']],
      ['followUpDate', 'Follow-up date', 'date'],
      ['linkUrl', 'Live link URL (required to verify)'],
      ['referralNote', 'Referral traffic note'],
      ['notes', 'Notes', 'area'],
    ],
  },
  citations: {
    title: 'Citations',
    required: ['directory'],
    cols: ['directory', 'status'],
    fields: [
      ['directory', 'Directory *'],
      ['url', 'Listing URL'],
      ['nameUsed', 'Name used'],
      ['phoneUsed', 'Phone used'],
      ['addressUsed', 'Address used'],
      ['websiteUsed', 'Website used'],
      ['status', 'Status', 'select', ['planned', 'submitted', 'verified-live', 'needs-fix', 'rejected']],
      ['notes', 'Notes', 'area'],
    ],
  },
  outreach: {
    title: 'Outreach log',
    cols: ['channel', 'summary'],
    fields: [
      ['channel', 'Channel', 'select', ['email', 'phone', 'in-person', 'form', 'social']],
      ['summary', 'What was sent / discussed', 'area'],
      ['outcome', 'Outcome'],
    ],
  },
  seotasks: {
    title: 'Keyword map & SEO tasks',
    required: ['title'],
    cols: ['title', 'primaryKeyword', 'done'],
    fields: [
      ['title', 'Task *'],
      ['pageType', 'Page type'],
      ['pageSlug', 'Page slug'],
      ['primaryKeyword', 'Primary keyword'],
      ['secondaryKeywords', 'Secondary keywords (comma separated)', 'csv'],
      ['intent', 'Intent', 'select', ['commercial', 'local', 'informational', 'navigational']],
      ['done', 'Done', 'check'],
      ['notes', 'Notes', 'area'],
    ],
  },
  redirects: {
    title: 'Redirects (301)',
    required: ['from', 'to'],
    cols: ['from', 'to'],
    fields: [['from', 'From path (e.g. /old-page) *'], ['to', 'To path or URL *'], ['code', 'Code', 'number']],
  },
};

// -------------------------------------------------------------
// REUSABLE IMAGE PICKER + DEVICE UPLOADER + MEDIA LIBRARY MODAL
// -------------------------------------------------------------
function MediaPickerModal({ open, onClose, onSelect }) {
  const [uploadedItems, setUploadedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    Promise.all([
      api.get('/admin/media').then((r) => (Array.isArray(r.data) ? r.data : [])).catch(() => []),
      api
        .get('/admin/gallery')
        .then((r) =>
          (Array.isArray(r.data) ? r.data : [])
            .filter((g) => g.status !== 'archived' && g.image && !String(g.serviceSlug || '').startsWith('__cms_'))
            .map((g) => ({
              _id: `gal_${g._id}`,
              title: g.caption || g.alt || 'Gallery Photo',
              alt: g.alt || g.caption || '',
              url: g.image,
              section: 'gallery',
              provider: 'mongodb',
            }))
        )
        .catch(() => []),
    ])
      .then(([mItems, gItems]) => setUploadedItems([...mItems, ...gItems]))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;
  const combined = [...uploadedItems, ...BUILTIN_MEDIA_ASSETS];
  const visible = filter === 'all' ? combined : combined.filter((x) => x.section === filter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-navy-900">Choose Image from Library</h3>
            <p className="text-xs text-slate-500">Pick from your uploaded media or built-in photography</p>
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
            <p className="text-sm text-slate-500 py-8 text-center">Loading images…</p>
          ) : visible.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">No images in this category yet.</div>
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
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-xs font-semibold text-navy-900">{asset.title || 'Untitled'}</p>
                    <p className="truncate text-[10px] text-slate-500 capitalize">
                      {asset.section} · {asset.provider}
                    </p>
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

function ImagePickerField({ label, value, onChange, section = 'other', onAltSuggest }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  async function handleFileChange(e) {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setErr('');

    if (!rawFile.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|avif|ico|heic)$/i.test(rawFile.name)) {
      setErr('Please choose a valid image file from your device.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    setProgress(5);
    try {
      const file = await prepareUploadFile(rawFile);
      if (file.size > MAX_UPLOAD_BYTES) {
        setErr('Image is larger than 8 MB even after compression. Choose a smaller photo.');
        return;
      }

      const fd = new FormData();
      fd.append('image', file);
      fd.append('section', normalizeSection(section));
      fd.append('title', file.name.replace(/\.[^.]+$/, ''));

      let uploaded = false;
      try {
        await api.get('/admin/media/status');
        const r = await api.post('/admin/media/upload', fd, {
          onUploadProgress: (ev) => {
            if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100));
          },
        });
        onChange(r.data.url);
        if (onAltSuggest && r.data.asset?.alt) onAltSuggest(r.data.asset.alt);
        uploaded = true;
      } catch (upErr) {
        if (upErr.response?.status === 404 || !upErr.response) {
          const dataUrl = await fileToCompressedDataUrl(file);
          onChange(dataUrl);
          uploaded = true;
        } else {
          throw upErr;
        }
      }
      if (!uploaded) {
        const dataUrl = await fileToCompressedDataUrl(file);
        onChange(dataUrl);
      }
    } catch (er) {
      setErr(er.response?.data?.error || 'Upload failed. Ensure your backend has deployed latest upload support.');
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
          <button type="button" onClick={() => onChange('')} className="text-xs font-medium text-red-600 hover:underline">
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
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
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
              <input type="file" className="sr-only" accept="image/*" aria-label={label} disabled={uploading} onChange={handleFileChange} />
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
  usePageMeta('Admin Sign In | Ritesh Cleaning Service', 'Private admin login.', { noindex: true });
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
          <p className="text-xs text-slate-500">Sign in to manage every page, section, and image across all devices</p>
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

        {err && (
          <p role="alert" className="text-sm font-medium text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
            {err}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary w-full !py-2.5">
          {loading ? 'Verifying...' : 'Sign in'}
        </button>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Need help?</span>
          <Link to="/" className="text-brand hover:underline">
            Return to Home
          </Link>
        </div>
      </form>
    </div>
  );
}

const menu = [
  ['', 'Dashboard'],
  ['sections', 'Homepage & About'],
  ['services', 'Services'],
  ['areas', 'Locations'],
  ['gallery', 'Gallery'],
  ['videos', 'Videos & Showcase'],
  ['testimonials', 'Testimonials'],
  ['blog', 'Blog'],
  ['media', 'Media Library'],
  ['enquiries', 'Enquiries'],
  ['settings', 'Site Settings'],
];

export function AdminLayout() {
  usePageMeta('Admin Dashboard | Ritesh Cleaning Service', 'Private operations CMS.', { noindex: true });
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (!getToken()) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <div className="flex items-center justify-between bg-navy-900 px-4 py-2.5 text-white md:hidden sticky top-0 z-30 shadow-md">
        <span className="font-bold flex items-center gap-2.5 text-sm">
          <img src="/images/ritesh-logo.png" alt="Ritesh Cleaning Service" className="h-8 w-8 rounded-full object-contain bg-white" />
          Ritesh CMS
        </span>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 min-h-[44px] text-xs font-semibold"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Close admin menu' : 'Open admin menu'}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
          <span>{open ? 'Close' : 'Menu'}</span>
        </button>
      </div>
      <aside className={`${open ? 'block' : 'hidden'} w-full bg-navy-900 p-4 text-sm text-slate-200 md:block md:w-64 md:shrink-0`}>
        <div className="mb-5 hidden md:flex items-center gap-3 px-1">
          <img src="/images/ritesh-logo.png" alt="Ritesh Cleaning Service" className="h-10 w-10 rounded-full object-contain bg-white shrink-0" />
          <div>
            <p className="text-base font-bold text-white leading-tight">Ritesh CMS</p>
            <p className="text-[11px] text-sky-200/80">Website Management</p>
          </div>
        </div>
        <nav aria-label="Admin" className="space-y-1">
          {menu.map(([to, l]) => (
            <NavLink
              key={to}
              end={to === ''}
              to={`/admin/${to}`}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center rounded-xl px-3.5 py-2.5 min-h-[44px] transition ${isActive ? 'bg-brand text-white font-semibold shadow-sm' : 'hover:bg-white/10 text-slate-200'}`
              }
            >
              {l}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 pt-4 border-t border-white/10 space-y-2">
          <Link to="/" className="flex items-center min-h-[40px] px-3 text-xs text-sky-200 hover:underline">
            ← View public website
          </Link>
          <button
            type="button"
            className="flex items-center min-h-[40px] px-3 text-xs text-slate-400 hover:text-white underline"
            onClick={() => {
              setToken(null);
              nav('/admin/login');
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}

// -------------------------------------------------------------
// DASHBOARD
// -------------------------------------------------------------
export function Dashboard() {
  const [d, setD] = useState(null);

  useEffect(() => {
    api.get('/admin/dashboard').then((r) => setD(r.data));
  }, []);

  if (!d) return <p className="text-sm text-slate-500">Loading…</p>;
  const cnt = (arr, k) => (arr || []).find((x) => x._id === k)?.n || 0;
  const Tile = ({ t, v, to }) => (
    <Link to={to} className="card block hover:border-brand transition">
      <p className="text-xs sm:text-sm text-slate-500">{t}</p>
      <p className="mt-1 text-2xl sm:text-3xl font-bold text-navy-900">{v}</p>
    </Link>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your website content, enquiries, services, and photos from any device.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Tile t="New enquiries" v={d.enquiries.new} to="/admin/enquiries" />
        <Tile t="Total enquiries" v={d.enquiries.total} to="/admin/enquiries" />
        <Tile t="Published services" v={cnt(d.services, 'published')} to="/admin/services" />
        <Tile t="Draft services" v={cnt(d.services, 'draft')} to="/admin/services" />
        <Tile t="Published locations" v={cnt(d.areas, 'published')} to="/admin/areas" />
        <Tile t="Published blog posts" v={cnt(d.posts, 'published')} to="/admin/blog" />
      </div>

      <div className="card">
        <h2 className="text-lg font-bold text-navy-900">Quick Actions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/admin/sections" className="rounded-xl border border-slate-200 p-4 hover:border-brand transition">
            <p className="font-semibold text-sm text-navy-900">Homepage &amp; About</p>
            <p className="text-xs text-slate-500 mt-1">Hero photo, text, and About Us details</p>
          </Link>
          <Link to="/admin/services" className="rounded-xl border border-slate-200 p-4 hover:border-brand transition">
            <p className="font-semibold text-sm text-navy-900">Services</p>
            <p className="text-xs text-slate-500 mt-1">Add, edit, or publish cleaning services</p>
          </Link>
          <Link to="/admin/media" className="rounded-xl border border-slate-200 p-4 hover:border-brand transition">
            <p className="font-semibold text-sm text-navy-900">Media Library</p>
            <p className="text-xs text-slate-500 mt-1">Upload photos directly from phone or PC</p>
          </Link>
          <Link to="/admin/settings" className="rounded-xl border border-slate-200 p-4 hover:border-brand transition">
            <p className="font-semibold text-sm text-navy-900">Site Settings</p>
            <p className="text-xs text-slate-500 mt-1">Logo, phone, WhatsApp, address &amp; SEO</p>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">Enquiries by service</h2>
          <ul className="mt-3 text-sm space-y-1.5">
            {d.byService.map((b) => (
              <li key={b._id} className="flex justify-between border-b border-slate-100 pb-1 last:border-0">
                <span>{b._id}</span>
                <span className="font-semibold text-navy-900">{b.n}</span>
              </li>
            ))}
            {!d.byService.length && <li className="text-slate-500">No enquiries yet.</li>}
          </ul>
        </div>
        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">Recent updates</h2>
          <ul className="mt-3 text-sm space-y-1.5 max-h-52 overflow-auto">
            {d.recent.map((r) => (
              <li key={r._id} className="text-slate-600">
                <span className="font-medium text-navy-900">{r.user}</span> · {r.action} · {r.entity}
              </li>
            ))}
            {!d.recent.length && <li className="text-slate-500">None yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function SeoAudit() {
  const [a, setA] = useState(null);
  useEffect(() => {
    api.get('/admin/seo-audit').then((r) => setA(r.data));
  }, []);
  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">SEO audit</h1>
      <p className="mt-1 text-sm text-slate-500">
        Checks stored content: missing/duplicate/long metadata, missing alt text, noindex, broken internal references, weak linking, redirect chains.
      </p>
      {!a ? (
        <p className="mt-4">Running…</p>
      ) : (
        <>
          <p className="mt-4 font-semibold">
            {a.checkedPages} published pages checked · {a.issueCount} issues
          </p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="p-2.5">Page</th>
                  <th className="p-2.5">Issue</th>
                </tr>
              </thead>
              <tbody>
                {a.issues.map((i, n) => (
                  <tr key={n} className="border-b">
                    <td className="p-2.5">
                      <code>{i.path}</code>
                    </td>
                    <td className="p-2.5">{i.issue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// CONTROLLED FORM FIELD & UNIFORM RESOURCE CRUD
// -------------------------------------------------------------
function ControlledLinesField({ value, onChange, rows = 4, placeholder }) {
  const [text, setText] = useState(() => lines(value));
  useEffect(() => {
    setText(lines(value));
  }, [JSON.stringify(value || [])]);
  return (
    <textarea
      className="input mt-1"
      rows={rows}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        onChange(
          next
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean)
        );
      }}
    />
  );
}

function ControlledCsvField({ value, onChange }) {
  const [text, setText] = useState(() => csv(value));
  useEffect(() => {
    setText(csv(value));
  }, [JSON.stringify(value || [])]);
  return (
    <input
      className="input mt-1"
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        onChange(
          next
            .split(',')
            .map((x) => cleanSlug(x))
            .filter(Boolean)
        );
      }}
    />
  );
}

function ControlledFaqField({ value, onChange }) {
  const [text, setText] = useState(() => faqText(value));
  useEffect(() => {
    setText(faqText(value));
  }, [JSON.stringify(value || [])]);
  return (
    <textarea
      className="input mt-1"
      rows={5}
      placeholder="Question text || Answer text"
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        onChange(parseFaq(next));
      }}
    />
  );
}

function Field({ def, value, onChange }) {
  const [key, label, type = 'text', opts] = def;
  const base = 'input mt-1';
  if (type === 'area') return <label className="block text-sm font-medium text-navy-900">{label}<textarea className={base} rows={5} value={value || ''} onChange={(e) => onChange(e.target.value)} /></label>;
  if (type === 'select') return <label className="block text-sm font-medium text-navy-900">{label}<select className={base} value={value || opts[0]} onChange={(e) => onChange(e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>;
  if (type === 'check') return <label className="flex items-center gap-2 text-sm font-medium pt-1"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
  if (type === 'number') return <label className="block text-sm font-medium text-navy-900">{label}<input className={base} type="number" min={0} value={value ?? 0} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} /></label>;
  if (type === 'date') return <label className="block text-sm font-medium text-navy-900">{label}<input className={base} type="date" value={dateIn(value)} onChange={(e) => onChange(e.target.value || null)} /></label>;
  if (type === 'lines') return <label className="block text-sm font-medium text-navy-900">{label}<ControlledLinesField value={value} onChange={onChange} /></label>;
  if (type === 'csv') return <label className="block text-sm font-medium text-navy-900">{label}<ControlledCsvField value={value} onChange={onChange} /></label>;
  if (type === 'faq') return <label className="block text-sm font-medium text-navy-900">{label}<ControlledFaqField value={value} onChange={onChange} /></label>;
  if (type === 'image') return <ImagePickerField label={label} value={value} onChange={onChange} section={opts || 'other'} />;
  return <label className="block text-sm font-medium text-navy-900">{label}<input className={base} value={value || ''} onChange={(e) => onChange(e.target.value)} /></label>;
}

function cleanResourcePayload(name, edit) {
  const { _id, ...body } = edit;
  for (const k of ['name', 'title', 'summary', 'excerpt', 'priceNote', 'heroImage', 'heroImageAlt', 'image', 'alt', 'caption']) {
    if (typeof body[k] === 'string') body[k] = body[k].trim();
  }
  if (body.slug) body.slug = cleanSlug(body.slug);
  if (body.sortOrder !== undefined) body.sortOrder = Math.max(0, Number(body.sortOrder) || 0);
  if (name === 'gallery' && body.image && !body.alt) {
    body.alt = body.caption || 'Cleaning project photograph';
  }
  return { _id, body };
}

export function Resource({ name }) {
  const cfg = RES[name];
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [videoUploadingIdx, setVideoUploadingIdx] = useState(null);
  const isContent = CONTENT_RESOURCES.includes(name);

  const load = useCallback(() => api.get(`/admin/${name}`).then((r) => setRows(r.data)), [name]);
  useEffect(() => {
    setEdit(null);
    setMsg(null);
    load();
  }, [load]);

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    const { _id, body } = cleanResourcePayload(name, edit);
    for (const reqField of cfg.required || []) {
      if (!String(body[reqField] || '').trim()) {
        setMsg({ type: 'err', text: `Please complete the required "${reqField}" field before saving.` });
        return;
      }
    }
    if (name === 'testimonials' && body.status === 'published' && !body.consentGiven) {
      setMsg({ type: 'err', text: 'Customer consent checkbox must be checked before publishing a testimonial.' });
      return;
    }

    setSaving(true);
    try {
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
      : 'Archive this item? (It is hidden from public visitors until republished.)';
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
          <h1 className="text-2xl font-bold text-navy-900">
            {edit._id ? 'Edit' : 'New'} — {cfg.title}
          </h1>
          <button type="button" className="btn btn-ghost text-xs" onClick={() => setEdit(null)}>
            Cancel
          </button>
        </div>
        {cfg.fields.map((d) => (
          <Field key={d[0] + (edit._id || 'new')} def={d} value={edit[d[0]]} onChange={(v) => setEdit((x) => ({ ...x, [d[0]]: v }))} />
        ))}
        {msg && (
          <p role="alert" className={`rounded-xl p-3 text-sm font-medium ${msg.type === 'err' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {msg.text}
          </p>
        )}
        <div className="flex gap-3 pt-2">
          <button disabled={saving} className="btn btn-primary">
            {saving ? 'Saving…' : 'Save & Sync'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>
            Cancel
          </button>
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
        <div
          role="status"
          className={`mt-3 rounded-xl px-4 py-2.5 text-sm font-medium flex items-center gap-2 ${
            msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      {/* Mobile-friendly card list */}
      <div className="mt-4 space-y-3 md:hidden">
        {rows.map((r) => {
          const thumb = r.heroImage || r.image;
          const primaryCol = cfg.cols[0];
          return (
            <div key={r._id} className="card !p-4 space-y-3">
              <div className="flex items-start gap-3">
                {isContent && thumb && (
                  <img
                    src={resolveImageUrl(thumb)}
                    alt=""
                    onError={(e) => { e.currentTarget.src = FALLBACK_IMAGE; }}
                    className="h-14 w-20 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy-900 truncate">{String(r[primaryCol] ?? 'Untitled')}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {r.status && (
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                          r.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : r.status === 'draft'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    )}
                    {cfg.cols.slice(1).filter((c) => c !== 'status').map((c) => (
                      <span key={c} className="truncate">
                        {c.toLowerCase().includes('date') && r[c] ? dateIn(r[c]) : String(r[c] ?? '')}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button type="button" className="btn btn-primary !py-2 !px-3.5 text-xs flex-1" onClick={() => setEdit(r)}>
                  Edit
                </button>
                {isContent && (
                  <button type="button" onClick={() => togglePublish(r)} className="btn btn-ghost !py-2 !px-3.5 text-xs flex-1">
                    {r.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                )}
                <button type="button" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 min-h-[40px]" onClick={() => del(r, true)}>
                  Delete
                </button>
              </div>
            </div>
          );
        })}
        {!rows.length && (
          <div className="card text-center text-sm text-slate-500">Nothing here yet.</div>
        )}
      </div>

      {/* Desktop table */}
      <div className="mt-4 hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-slate-600">
              {isContent && <th className="p-3 w-16">Img</th>}
              {cfg.cols.map((c) => (
                <th key={c} className="p-3 capitalize font-semibold">
                  {c}
                </th>
              ))}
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
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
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
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            r.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : r.status === 'draft'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {r.status}
                        </span>
                      ) : typeof r[c] === 'boolean' ? (
                        r[c] ? 'Yes' : 'No'
                      ) : c.toLowerCase().includes('date') && r[c] ? (
                        dateIn(r[c])
                      ) : (
                        String(r[c] ?? '—')
                      )}
                    </td>
                  ))}
                  <td className="whitespace-nowrap p-3 text-right space-x-3">
                    {isContent && (
                      <button type="button" onClick={() => togglePublish(r)} className="text-xs font-semibold text-slate-600 hover:text-brand underline">
                        {r.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                    )}
                    <button type="button" className="text-brand font-semibold hover:underline" onClick={() => setEdit(r)}>
                      Edit
                    </button>
                    {isContent ? (
                      <>
                        <button type="button" className="text-amber-600 hover:underline" onClick={() => del(r, false)}>
                          Archive
                        </button>
                        <button type="button" className="text-red-600 hover:underline" onClick={() => del(r, true)}>
                          Delete
                        </button>
                      </>
                    ) : (
                      <button type="button" className="text-red-600 hover:underline" onClick={() => del(r, true)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td className="p-6 text-slate-500 text-center" colSpan={cfg.cols.length + (isContent ? 2 : 1)}>
                  Nothing here yet.
                </td>
              </tr>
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
  useEffect(() => {
    load();
  }, [load]);
  const upd = async (id, body) => {
    const r = await api.patch(`/admin/enquiries/${id}`, body);
    setRows((x) => x.map((y) => (y._id === id ? r.data : y)));
    setNote('');
  };
  async function exportCsv() {
    try {
      const r = await api.get('/admin/enquiries-export.csv', { responseType: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(r.data);
      a.download = 'enquiries.csv';
      a.click();
    } catch {
      alert('Export requires admin role');
    }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">Enquiries & bookings</h1>
        <button className="btn btn-ghost" onClick={exportCsv}>
          Export CSV (admin)
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search name, phone, email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input max-w-[180px]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
          <option value="">All statuses</option>
          {['new', 'contacted', 'quoted', 'won', 'lost', 'spam'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <div key={r._id} className="card !p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <button className="text-left" onClick={() => setOpen(open === r._id ? null : r._id)}>
                <p className="font-semibold text-navy-900">
                  {r.name} <span className="text-xs font-normal text-slate-500">· {r.type} · {new Date(r.createdAt).toLocaleString('en-IN')}</span>
                </p>
                <p className="text-sm">
                  {r.phone}
                  {r.email && ` · ${r.email}`}
                  {r.serviceSlug && ` · ${r.serviceSlug}`}
                </p>
              </button>
              <select className="input !w-auto !py-1" value={r.status} onChange={(e) => upd(r._id, { status: e.target.value })} aria-label="Update status">
                {['new', 'contacted', 'quoted', 'won', 'lost', 'spam'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {open === r._id && (
              <div className="mt-3 border-t pt-3 text-sm">
                <p className="whitespace-pre-wrap">{r.message || 'No message.'}</p>
                {r.preferredDate && <p className="mt-1">Preferred date: {r.preferredDate}</p>}
                <ul className="mt-3 space-y-1">
                  {r.notes?.map((n, i) => (
                    <li key={i} className="rounded bg-slate-50 p-2">
                      {n.text} <span className="text-xs text-slate-500">— {n.by}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex gap-2">
                  <input className="input" placeholder="Internal note" value={note} onChange={(e) => setNote(e.target.value)} />
                  <button className="btn btn-primary" onClick={() => note && upd(r._id, { note })}>
                    Add
                  </button>
                </div>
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
// HOMEPAGE & ABOUT SECTIONS CMS (100% SYNCED SCHEMA KEYS)
// -------------------------------------------------------------
async function saveCmsSectionOverride(areaSlug, image, alt, textPayload = {}) {
  const galRes = await api.get('/admin/gallery').catch(() => ({ data: [] }));
  const existing = (galRes.data || []).find((g) => g.serviceSlug === '__cms_override__' && g.areaSlug === areaSlug);
  const payload = {
    image: image || '/images/hero-home.jpg',
    alt: alt || 'Ritesh Cleaning Service',
    caption: JSON.stringify(textPayload || {}),
    serviceSlug: '__cms_override__',
    areaSlug,
    status: 'published',
  };
  if (existing?._id) {
    return api.put(`/admin/gallery/${existing._id}`, payload);
  }
  return api.post('/admin/gallery', payload);
}

const DEFAULT_VIDEO_SHOWCASE = {
  enabled: true,
  badge: 'Our Team in Action',
  heading: 'Real Cleaning & Sealing Work Across Chandigarh Tricity',
  subheading: 'Watch how our trained crew handles glass cleaning, silicone sealing, water tank sanitization, and deep property care with professional equipment.',
  items: [
    { type: 'video', url: '/videos/cleaning-showcase.mp4', label: 'Ritesh Cleaning Service on-site cleaning demonstration video 1' },
    { type: 'video', url: '/videos/cleaning-showcase-2.mp4', label: 'Ritesh Cleaning Service on-site cleaning demonstration video 2' },
  ],
};

export function SectionsEditor({ initialTab = 'hero' }) {
  const [settings, setSettings] = useState(null);
  const [tab, setTab] = useState(initialTab);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [videoUploadingIdx, setVideoUploadingIdx] = useState(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    Promise.all([
      api.get('/admin/settings'),
      api.get('/admin/gallery').catch(() => ({ data: [] })),
    ]).then(([r, galRes]) => {
      const data = r.data || {};
      const ov = {};
      for (const g of galRes.data || []) {
        if (g.serviceSlug === '__cms_override__' && g.areaSlug && g.status !== 'archived') {
          let parsed = {};
          try { if (g.caption?.startsWith('{')) parsed = JSON.parse(g.caption); } catch { /* ignore */ }
          ov[g.areaSlug] = { image: g.image, alt: g.alt, ...parsed };
        }
      }
      setSettings({
        ...data,
        homeContent: {
          ...defaultHomeContent,
          ...(data.homeContent || {}),
          ...(ov.homeHero || {}),
          ...(ov.homeHero?.image ? { heroImage: ov.homeHero.image, heroImageAlt: ov.homeHero.alt } : {}),
          videoShowcase: ov.videoShowcase?.videoShowcase || data.homeContent?.videoShowcase || DEFAULT_VIDEO_SHOWCASE,
        },
        aboutContent: {
          ...defaultAboutContent,
          ...(data.aboutContent || {}),
          ...(ov.aboutTeam || {}),
          ...(ov.aboutTeam?.image ? { teamImage: ov.aboutTeam.image, teamImageAlt: ov.aboutTeam.alt } : {}),
          ...(ov.aboutEq1?.image ? { equipmentImage1: ov.aboutEq1.image, equipmentImage1Alt: ov.aboutEq1.alt } : {}),
          ...(ov.aboutEq2?.image ? { equipmentImage2: ov.aboutEq2.image, equipmentImage2Alt: ov.aboutEq2.alt } : {}),
        },
      });
    });
  }, []);

  if (!settings) return <p>Loading homepage & section configuration…</p>;

  const hc = settings.homeContent || defaultHomeContent;
  const ab = settings.aboutContent || defaultAboutContent;
  const setHomeField = (key, val) => setSettings((s) => ({ ...s, homeContent: { ...(s.homeContent || {}), [key]: val } }));
  const setPromoField = (key, val) => setHomeField('promoBanner', { ...(hc.promoBanner || defaultHomeContent.promoBanner), [key]: val });
  const setHiwField = (key, val) => setHomeField('howItWorks', { ...(hc.howItWorks || defaultHomeContent.howItWorks), [key]: val });
  const setCommField = (key, val) => setHomeField('commercialSection', { ...(hc.commercialSection || defaultHomeContent.commercialSection), [key]: val });
  const setCtaField = (key, val) => setHomeField('ctaBanner', { ...(hc.ctaBanner || defaultHomeContent.ctaBanner), [key]: val });
  const setAboutField = (key, val) => setSettings((s) => ({ ...s, aboutContent: { ...(s.aboutContent || {}), [key]: val } }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await api.put('/admin/settings', {
        homeContent: settings.homeContent,
        aboutContent: settings.aboutContent,
      });
      const backendDroppedSettings =
        (settings.homeContent?.heroImage && r.data?.homeContent?.heroImage !== settings.homeContent.heroImage) ||
        (settings.aboutContent?.teamImage && r.data?.aboutContent?.teamImage !== settings.aboutContent.teamImage) ||
        (settings.homeContent?.heroTitle && r.data?.homeContent?.heroTitle !== settings.homeContent.heroTitle);

      if (backendDroppedSettings) {
        const h = settings.homeContent || {};
        const a = settings.aboutContent || {};
        await Promise.all([
          saveCmsSectionOverride('homeHero', h.heroImage, h.heroImageAlt, {
            heroBadge: h.heroBadge,
            heroTitle: h.heroTitle,
            heroSubtitle: h.heroSubtitle,
          }),
          saveCmsSectionOverride('aboutTeam', a.teamImage, a.teamImageAlt, {
            heroBadge: a.heroBadge,
            heroTitle: a.heroTitle,
            heroSubtitle: a.heroSubtitle,
          }),
          saveCmsSectionOverride('videoShowcase', '/images/hero-home.jpg', 'Video Showcase', {
            videoShowcase: h.videoShowcase || DEFAULT_VIDEO_SHOWCASE,
          }),
        ]);
      } else {
        setSettings((s) => ({ ...s, ...r.data }));
      }
      emitContentUpdated();
      setMsg({ type: 'ok', text: 'Saved permanently to MongoDB! Changes are now live on the website.' });
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || er.message || 'Could not save sections.' });
    } finally {
      setSaving(false);
    }
  }

  const tabs = [
    ['hero', 'Hero & Promo Banner'],
    ['videos', 'Videos & Showcase'],
    ['sections', 'Home Sections & Toggles'],
    ['transforms', 'Before & After Showcase'],
    ['toolkit', 'Toolkit, Checklist & Vetting'],
    ['commercial', 'Commercial & CTA Banner'],
    ['about', 'About Us Page'],
  ];

  const vs = hc.videoShowcase || DEFAULT_VIDEO_SHOWCASE;
  const vsItems = Array.isArray(vs.items) ? vs.items : DEFAULT_VIDEO_SHOWCASE.items;
  const setVsField = (key, val) => setHomeField('videoShowcase', { ...vs, [key]: val });
  const handleVideoFile = async (idx, file) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setMsg({
        type: 'err',
        text: 'Video file is larger than 25 MB. Please compress it under 25 MB or paste an MP4 / YouTube video URL.',
      });
      return;
    }
    setVideoUploadingIdx(idx);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const CHUNK_BYTES = 750 * 1024; // ~1 MB base64 per request (under 2 MB JSON limit)
      const totalChunks = Math.ceil(buf.length / CHUNK_BYTES);
      const videoId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const mimeType = file.type || 'video/mp4';

      for (let i = 0; i < totalChunks; i++) {
        setMsg({ type: 'ok', text: `Uploading video part ${i + 1} of ${totalChunks} to MongoDB…` });
        const slice = buf.subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES);
        let bin = '';
        for (let j = 0; j < slice.length; j += 0x8000) {
          bin += String.fromCharCode.apply(null, slice.subarray(j, j + 0x8000));
        }
        const b64 = btoa(bin);
        await api.post('/admin/gallery', {
          image: b64,
          alt: mimeType,
          caption: String(i),
          serviceSlug: '__cms_video_chunk__',
          areaSlug: videoId,
          status: 'published',
        });
      }

      const nextUrl = `cms-video://${videoId}`;
      setVsField(
        'items',
        vsItems.map((it, i) => (i === idx ? { ...it, type: 'video', url: nextUrl } : it))
      );
      setMsg({ type: 'ok', text: `Video uploaded (${totalChunks} part(s))! Click "Save & Publish Changes" to make it live.` });
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || er.message || 'Video upload failed.' });
    } finally {
      setVideoUploadingIdx(null);
    }
  };

  const stats = Array.isArray(hc.trustStats) && hc.trustStats.length ? hc.trustStats : defaultHomeContent.trustStats;
  const highlights = Array.isArray(hc.heroHighlights) && hc.heroHighlights.length ? hc.heroHighlights : defaultHomeContent.heroHighlights;
  const transforms = Array.isArray(hc.transformations) && hc.transformations.length ? hc.transformations : defaultHomeContent.transformations;
  const hiw = hc.howItWorks || defaultHomeContent.howItWorks;
  const hiwSteps = Array.isArray(hiw.steps) && hiw.steps.length ? hiw.steps : defaultHomeContent.howItWorks.steps;
  const toolkitItems = Array.isArray(hc.toolkitItems) && hc.toolkitItems.length ? hc.toolkitItems : defaultHomeContent.toolkitItems;
  const checklistRooms = hc.checklistRooms || defaultHomeContent.checklistRooms;
  const vettingSteps = Array.isArray(hc.vettingSteps) && hc.vettingSteps.length ? hc.vettingSteps : defaultHomeContent.vettingSteps;
  const comm = hc.commercialSection || defaultHomeContent.commercialSection;
  const commFeatures = Array.isArray(comm.features) && comm.features.length ? comm.features : defaultHomeContent.commercialSection.features;
  const cta = hc.ctaBanner || defaultHomeContent.ctaBanner;
  const storyParagraphs = Array.isArray(ab.storyParagraphs) && ab.storyParagraphs.length ? ab.storyParagraphs : defaultAboutContent.storyParagraphs;
  const coreValues = Array.isArray(ab.coreValues) && ab.coreValues.length ? ab.coreValues : defaultAboutContent.coreValues;
  const equipmentItems = Array.isArray(ab.equipmentItems) && ab.equipmentItems.length ? ab.equipmentItems : defaultAboutContent.equipmentItems;

  return (
    <form onSubmit={save} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Homepage & About CMS</h1>
          <p className="text-xs text-slate-500 mt-0.5">Every homepage section and About page block is editable centrally across devices.</p>
        </div>
        <button disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : 'Save & Publish Changes'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === id ? 'bg-brand text-white shadow' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
            msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      {tab === 'videos' && (
        <div className="card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-navy-900">Homepage Video &amp; Work Showcase</h2>
              <p className="text-xs text-slate-500">Add, replace, or remove videos and photos in the &ldquo;Our Team in Action&rdquo; homepage section.</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={vs.enabled !== false}
                onChange={(e) => setVsField('enabled', e.target.checked)}
              />
              Show on Homepage
            </label>
          </div>

          <label className="block text-sm font-medium">
            Section Badge
            <input className="input mt-1" value={vs.badge || ''} onChange={(e) => setVsField('badge', e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Section Heading
            <input className="input mt-1" value={vs.heading || ''} onChange={(e) => setVsField('heading', e.target.value)} />
          </label>
          <label className="block text-sm font-medium">
            Section Description
            <textarea className="input mt-1" rows={2} value={vs.subheading || ''} onChange={(e) => setVsField('subheading', e.target.value)} />
          </label>

          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-navy-900">Showcase Videos &amp; Photos ({vsItems.length})</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setVsField('items', [...vsItems, { type: 'video', url: '', label: 'Cleaning work demonstration video' }])
                  }
                  className="btn btn-ghost !py-1.5 !px-3 text-xs"
                >
                  <Plus size={14} /> Add Video
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setVsField('items', [...vsItems, { type: 'image', url: '', label: 'Cleaning work photo' }])
                  }
                  className="btn btn-ghost !py-1.5 !px-3 text-xs"
                >
                  <Plus size={14} /> Add Image
                </button>
              </div>
            </div>

            {vsItems.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-brand uppercase">Item #{idx + 1}</span>
                    <select
                      className="input !w-auto !py-1 !px-2.5 text-xs"
                      value={item.type || 'video'}
                      onChange={(e) =>
                        setVsField('items', vsItems.map((x, i) => (i === idx ? { ...x, type: e.target.value } : x)))
                      }
                    >
                      <option value="video">Video</option>
                      <option value="image">Image</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVsField('items', vsItems.filter((_, i) => i !== idx))}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>

                {item.type === 'image' ? (
                  <ImagePickerField
                    label="Showcase Image"
                    value={item.url || ''}
                    onChange={(v) => setVsField('items', vsItems.map((x, i) => (i === idx ? { ...x, url: v } : x)))}
                    section="gallery"
                  />
                ) : (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">
                      Video URL (e.g. /videos/cleaning-showcase.mp4, MP4 link, or YouTube URL)
                      <input
                        className="input mt-1 !py-2 text-xs"
                        placeholder="/videos/cleaning-showcase.mp4 or https://..."
                        value={item.url?.startsWith('data:') ? 'Uploaded video clip (saved in database)' : item.url || ''}
                        onChange={(e) =>
                          setVsField('items', vsItems.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))
                        }
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 btn btn-ghost !py-1.5 !px-3 text-xs cursor-pointer">
                      <Upload size={14} /> {videoUploadingIdx === idx ? 'Uploading video…' : 'Upload Video File (MP4, up to 25 MB)'}
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/*"
                        disabled={videoUploadingIdx === idx}
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) handleVideoFile(idx, f);
                        }}
                      />
                    </label>
                    {item.url && !item.url.includes('youtube.com') && !item.url.includes('youtu.be') && !item.url.startsWith('cms-video://') && (
                      <video controls playsInline preload="metadata" src={item.url} className="w-full max-h-48 rounded-lg bg-navy-950" />
                    )}
                    {item.url?.startsWith('cms-video://') && (
                      <p className="text-xs font-semibold text-emerald-700">✓ Video stored in MongoDB ({item.url})</p>
                    )}
                  </div>
                )}

                <label className="block text-xs font-semibold">
                  Caption / Description
                  <input
                    className="input mt-1 !py-2 text-xs"
                    value={item.label || ''}
                    onChange={(e) =>
                      setVsField('items', vsItems.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                    }
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'hero' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Homepage Hero Section</h2>
            <label className="block text-sm font-medium">Top Badge<input className="input mt-1" value={hc.heroBadge || ''} onChange={(e) => setHomeField('heroBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Hero Heading (H1)<input className="input mt-1" value={hc.heroTitle || ''} onChange={(e) => setHomeField('heroTitle', e.target.value)} /></label>
            <label className="block text-sm font-medium">Hero Description<textarea className="input mt-1" rows={3} value={hc.heroSubtitle || ''} onChange={(e) => setHomeField('heroSubtitle', e.target.value)} /></label>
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
                  <label className="block text-xs font-semibold">
                    Value #{idx + 1}
                    <input
                      className="input mt-1 !py-1.5"
                      value={item.value || ''}
                      onChange={(e) => setHomeField('trustStats', stats.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))}
                    />
                  </label>
                  <label className="block text-xs font-semibold">
                    Label #{idx + 1}
                    <input
                      className="input mt-1 !py-1.5"
                      value={item.label || ''}
                      onChange={(e) => setHomeField('trustStats', stats.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                    />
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
            <ImagePickerField label="Promo Banner Image" value={hc.promoBanner?.image || ''} onChange={(v) => setPromoField('image', v)} section="banners" />
            <label className="block text-sm font-medium">Banner Image Alt Text<input className="input mt-1" value={hc.promoBanner?.imageAlt || ''} onChange={(e) => setPromoField('imageAlt', e.target.value)} /></label>
          </div>
        </div>
      )}

      {tab === 'sections' && (
        <div className="space-y-6">
          <div className="card space-y-3">
            <h2 className="text-lg font-bold text-navy-900">Homepage Section Visibility</h2>
            <p className="text-xs text-slate-500">Show or hide any section across all visitors immediately.</p>
            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              {[
                ['showHowItWorksOnHome', 'Show "How It Works" 3 Steps', true],
                ['showServicesOnHome', 'Show Tailored Cleaning Services Grid', true],
                ['showBeforeAfterOnHome', 'Show Before & After Showcase', true],
                ['showToolkitOnHome', 'Show Cleaning Toolkit Section', true],
                ['showChecklistOnHome', 'Show 50-Point Room Checklist Explorer', true],
                ['showVettingOnHome', 'Show Cleaner Vetting & Security Process', true],
                ['showCommercialOnHome', 'Show Commercial & Office Showcase', true],
                ['showGalleryOnHome', 'Show Project Gallery Preview Grid', false],
                ['showTestimonialsOnHome', 'Show Consented Testimonials on Home', false],
                ['showBlogOnHome', 'Show Recent Cleaning Guides / Blog', true],
                ['showAdminShowcaseOnHome', 'Show Admin Command Showcase Block', false],
              ].map(([flag, label, defaultVal]) => {
                const checked = hc[flag] === undefined ? defaultVal : !!hc[flag];
                return (
                  <label key={flag} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium">
                    <input type="checkbox" checked={checked} onChange={(e) => setHomeField(flag, e.target.checked)} />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">How It Works (3 Steps)</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hiw.badge || ''} onChange={(e) => setHiwField('badge', e.target.value)} /></label>
              <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hiw.heading || ''} onChange={(e) => setHiwField('heading', e.target.value)} /></label>
            </div>
            <label className="block text-sm font-medium">Subheading<input className="input mt-1" value={hiw.subheading || ''} onChange={(e) => setHiwField('subheading', e.target.value)} /></label>
            {hiwSteps.map((step, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <p className="text-xs font-bold text-brand">Step {step.num || `0${idx + 1}`}</p>
                <input
                  className="input !py-1.5 text-sm font-semibold"
                  value={step.title || ''}
                  onChange={(e) => setHiwField('steps', hiwSteps.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                />
                <textarea
                  className="input !py-1.5 text-xs"
                  rows={2}
                  value={step.desc || ''}
                  onChange={(e) => setHiwField('steps', hiwSteps.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))}
                />
              </div>
            ))}
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Homepage Services Section Header</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.servicesBadge || ''} onChange={(e) => setHomeField('servicesBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.servicesHeading || ''} onChange={(e) => setHomeField('servicesHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Subheading<textarea className="input mt-1" rows={2} value={hc.servicesSubheading || ''} onChange={(e) => setHomeField('servicesSubheading', e.target.value)} /></label>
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
              <h3 className="text-base font-bold text-navy-900">Case #{idx + 1}: {t.title}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Tab Title
                  <input
                    className="input mt-1"
                    value={t.title || ''}
                    onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Room Label
                  <input
                    className="input mt-1"
                    value={t.room || ''}
                    onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, room: e.target.value } : x)))}
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Description
                <textarea
                  className="input mt-1"
                  rows={2}
                  value={t.desc || ''}
                  onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))}
                />
              </label>
              <ImagePickerField
                label="Showcase Image"
                value={t.image || ''}
                onChange={(v) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, image: v } : x)))}
                section="transformations"
              />
              <label className="block text-sm font-medium">
                Image Alt Text
                <input
                  className="input mt-1"
                  value={t.imageAlt || ''}
                  onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, imageAlt: e.target.value } : x)))}
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm font-medium">
                  Before Tag
                  <input
                    className="input mt-1"
                    value={t.beforeTag || ''}
                    onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, beforeTag: e.target.value } : x)))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  After Tag
                  <input
                    className="input mt-1"
                    value={t.afterTag || ''}
                    onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, afterTag: e.target.value } : x)))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Duration
                  <input
                    className="input mt-1"
                    value={t.time || ''}
                    onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, time: e.target.value } : x)))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Technique
                  <input
                    className="input mt-1"
                    value={t.method || ''}
                    onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, method: e.target.value } : x)))}
                  />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Result Summary
                <input
                  className="input mt-1"
                  value={t.result || ''}
                  onChange={(e) => setHomeField('transformations', transforms.map((x, i) => (i === idx ? { ...x, result: e.target.value } : x)))}
                />
              </label>
            </div>
          ))}
        </div>
      )}

      {tab === 'toolkit' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Cleaning Toolkit Section</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.toolkitBadge || ''} onChange={(e) => setHomeField('toolkitBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.toolkitHeading || ''} onChange={(e) => setHomeField('toolkitHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Subheading<textarea className="input mt-1" rows={2} value={hc.toolkitSubheading || ''} onChange={(e) => setHomeField('toolkitSubheading', e.target.value)} /></label>
            {toolkitItems.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <input className="input !py-1.5 text-sm font-semibold" value={item.title || ''} onChange={(e) => setHomeField('toolkitItems', toolkitItems.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                <input className="input !py-1.5 text-xs" value={item.specs || ''} onChange={(e) => setHomeField('toolkitItems', toolkitItems.map((x, i) => (i === idx ? { ...x, specs: e.target.value } : x)))} />
                <textarea className="input !py-1.5 text-xs" rows={2} value={item.desc || ''} onChange={(e) => setHomeField('toolkitItems', toolkitItems.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} />
              </div>
            ))}
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Room Checklist Explorer</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.checklistBadge || ''} onChange={(e) => setHomeField('checklistBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.checklistHeading || ''} onChange={(e) => setHomeField('checklistHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Subheading<input className="input mt-1" value={hc.checklistSubheading || ''} onChange={(e) => setHomeField('checklistSubheading', e.target.value)} /></label>
            {Object.entries(checklistRooms).map(([rKey, rVal]) => (
              <div key={rKey} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <label className="block text-xs font-bold uppercase text-brand">
                  Tab Name ({rKey})
                  <input
                    className="input mt-1 !py-1.5 text-sm"
                    value={rVal.name || ''}
                    onChange={(e) =>
                      setHomeField('checklistRooms', {
                        ...checklistRooms,
                        [rKey]: { ...rVal, name: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-medium">
                  Checklist Items (one per line)
                  <ControlledLinesField
                    rows={5}
                    value={rVal.items}
                    onChange={(arr) =>
                      setHomeField('checklistRooms', {
                        ...checklistRooms,
                        [rKey]: { ...rVal, items: arr },
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Cleaner Vetting & Security</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={hc.vettingBadge || ''} onChange={(e) => setHomeField('vettingBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={hc.vettingHeading || ''} onChange={(e) => setHomeField('vettingHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Subheading<input className="input mt-1" value={hc.vettingSubheading || ''} onChange={(e) => setHomeField('vettingSubheading', e.target.value)} /></label>
            {vettingSteps.map((step, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <p className="text-xs font-bold text-brand">Step {step.step}</p>
                <input className="input !py-1.5 text-sm font-semibold" value={step.title || ''} onChange={(e) => setHomeField('vettingSteps', vettingSteps.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                <textarea className="input !py-1.5 text-xs" rows={2} value={step.desc || ''} onChange={(e) => setHomeField('vettingSteps', vettingSteps.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'commercial' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Commercial & Office Showcase</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={comm.badge || ''} onChange={(e) => setCommField('badge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={comm.heading || ''} onChange={(e) => setCommField('heading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Description<textarea className="input mt-1" rows={3} value={comm.desc || ''} onChange={(e) => setCommField('desc', e.target.value)} /></label>
            <ImagePickerField label="Commercial Facility Image" value={comm.image || ''} onChange={(v) => setCommField('image', v)} section="services" />
            <label className="block text-sm font-medium">Image Alt Text<input className="input mt-1" value={comm.imageAlt || ''} onChange={(e) => setCommField('imageAlt', e.target.value)} /></label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Highlight Metric<input className="input mt-1" value={comm.statNumber || ''} onChange={(e) => setCommField('statNumber', e.target.value)} /></label>
              <label className="block text-sm font-medium">Metric Caption<input className="input mt-1" value={comm.statLabel || ''} onChange={(e) => setCommField('statLabel', e.target.value)} /></label>
              <label className="block text-sm font-medium">Primary CTA Text<input className="input mt-1" value={comm.ctaPrimaryText || ''} onChange={(e) => setCommField('ctaPrimaryText', e.target.value)} /></label>
              <label className="block text-sm font-medium">Primary CTA Link<input className="input mt-1" value={comm.ctaPrimaryLink || ''} onChange={(e) => setCommField('ctaPrimaryLink', e.target.value)} /></label>
            </div>
            <div className="space-y-2 pt-2">
              <p className="text-sm font-semibold text-navy-900">Feature Cards</p>
              {commFeatures.map((feat, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 grid sm:grid-cols-2 gap-2">
                  <input className="input !py-1.5 text-sm font-semibold" value={feat.title || ''} onChange={(e) => setCommField('features', commFeatures.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                  <input className="input !py-1.5 text-xs" value={feat.desc || ''} onChange={(e) => setCommField('features', commFeatures.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} />
                </div>
              ))}
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Bottom Homepage CTA Banner</h2>
            <label className="block text-sm font-medium">Badge<input className="input mt-1" value={cta.badge || ''} onChange={(e) => setCtaField('badge', e.target.value)} /></label>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={cta.heading || ''} onChange={(e) => setCtaField('heading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Subheading<textarea className="input mt-1" rows={2} value={cta.subheading || ''} onChange={(e) => setCtaField('subheading', e.target.value)} /></label>
            <label className="block text-sm font-medium">
              Bullet Points (one per line)
              <ControlledLinesField rows={3} value={cta.bullets} onChange={(arr) => setCtaField('bullets', arr)} />
            </label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium">Form Title<input className="input mt-1" value={cta.formTitle || ''} onChange={(e) => setCtaField('formTitle', e.target.value)} /></label>
              <label className="block text-sm font-medium">Form Subtitle<input className="input mt-1" value={cta.formSubtitle || ''} onChange={(e) => setCtaField('formSubtitle', e.target.value)} /></label>
            </div>
          </div>
        </div>
      )}

      {tab === 'about' && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-navy-900">About Us Header & Story</h2>
            <label className="block text-sm font-medium">Hero Badge<input className="input mt-1" value={ab.heroBadge || ''} onChange={(e) => setAboutField('heroBadge', e.target.value)} /></label>
            <label className="block text-sm font-medium">About Heading<input className="input mt-1" value={ab.heroTitle || ''} onChange={(e) => setAboutField('heroTitle', e.target.value)} /></label>
            <label className="block text-sm font-medium">About Subheading<textarea className="input mt-1" rows={2} value={ab.heroSubtitle || ''} onChange={(e) => setAboutField('heroSubtitle', e.target.value)} /></label>
            <label className="block text-sm font-medium">Story Section Heading<input className="input mt-1" value={ab.storyHeading || ''} onChange={(e) => setAboutField('storyHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">
              Story Paragraphs (separate paragraphs by blank line)
              <textarea
                className="input mt-1"
                rows={6}
                value={storyParagraphs.join('\n\n')}
                onChange={(e) =>
                  setAboutField(
                    'storyParagraphs',
                    e.target.value
                      .split(/\n{2,}/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                  )
                }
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
            <h2 className="text-lg font-bold text-navy-900">Core Pillars</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Badge<input className="input mt-1" value={ab.coreValuesBadge || ''} onChange={(e) => setAboutField('coreValuesBadge', e.target.value)} /></label>
              <label className="block text-sm font-medium">Heading<input className="input mt-1" value={ab.coreValuesHeading || ''} onChange={(e) => setAboutField('coreValuesHeading', e.target.value)} /></label>
            </div>
            {coreValues.map((cv, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <input className="input !py-1.5 text-sm font-semibold" value={cv.title || ''} onChange={(e) => setAboutField('coreValues', coreValues.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                <textarea className="input !py-1.5 text-xs" rows={2} value={cv.desc || ''} onChange={(e) => setAboutField('coreValues', coreValues.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} />
              </div>
            ))}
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
                  <input className="input !py-1.5 text-sm font-semibold" value={item.title || ''} onChange={(e) => setAboutField('equipmentItems', equipmentItems.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                  <textarea className="input !py-1.5 text-xs" rows={2} value={item.desc || ''} onChange={(e) => setAboutField('equipmentItems', equipmentItems.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <button disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : 'Save & Publish Changes'}
        </button>
      </div>
    </form>
  );
}

// -------------------------------------------------------------
// ALL PUBLIC PAGES CMS
// -------------------------------------------------------------
export function PagesEditor() {
  const [pages, setPages] = useState(null);
  const [selectedPage, setSelectedPage] = useState('whyChooseUsPage');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [videoUploadingIdx, setVideoUploadingIdx] = useState(null);

  useEffect(() => {
    api.get('/admin/settings').then((r) => {
      const existing = r.data?.pagesContent || {};
      const merged = { ...defaultPagesContent };
      for (const k of Object.keys(defaultPagesContent)) {
        merged[k] = { ...defaultPagesContent[k], ...(existing[k] || {}) };
      }
      setPages(merged);
    });
  }, []);

  if (!pages) return <p>Loading all website pages…</p>;

  const cur = pages[selectedPage] || {};
  const setPageField = (key, val) => setPages((p) => ({ ...p, [selectedPage]: { ...(p[selectedPage] || {}), [key]: val } }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await api.put('/admin/settings', { pagesContent: pages });
      emitContentUpdated();
      setMsg({ type: 'ok', text: `Saved! Updated page content (v${r.data.contentVersion || ''}) is live across all devices.` });
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Could not save page changes.' });
    } finally {
      setSaving(false);
    }
  }

  const pageTabs = [
    ['whyChooseUsPage', 'Why Choose Us'],
    ['pricingPage', 'Packages & Pricing'],
    ['faqsPage', 'FAQs Page'],
    ['servicesPage', 'Services Header'],
    ['areasPage', 'Service Areas Header'],
    ['galleryPage', 'Gallery Header'],
    ['reviewsPage', 'Reviews Page'],
    ['blogPage', 'Blog Header'],
    ['contactPage', 'Contact Page'],
    ['bookingPage', 'Book Cleaning Page'],
    ['quotePage', 'Get a Quote Page'],
    ['privacyPage', 'Privacy Policy'],
    ['termsPage', 'Terms & Conditions'],
  ];

  return (
    <form onSubmit={save} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">All Website Pages CMS</h1>
          <p className="text-xs text-slate-500 mt-0.5">Edit headlines, descriptions, FAQs, packages, contact text, and legal policies for every page.</p>
        </div>
        <button disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : 'Save & Publish Page'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {pageTabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSelectedPage(id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              selectedPage === id ? 'bg-brand text-white shadow' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
            msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {msg.type === 'err' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Page Hero Banner</h2>
        <label className="block text-sm font-medium">Badge<input className="input mt-1" value={cur.heroBadge || ''} onChange={(e) => setPageField('heroBadge', e.target.value)} /></label>
        <label className="block text-sm font-medium">Page Title (H1)<input className="input mt-1" value={cur.heroTitle || ''} onChange={(e) => setPageField('heroTitle', e.target.value)} /></label>
        <label className="block text-sm font-medium">Subtitle / Intro<textarea className="input mt-1" rows={2} value={cur.heroSubtitle || ''} onChange={(e) => setPageField('heroSubtitle', e.target.value)} /></label>
      </div>

      {selectedPage === 'whyChooseUsPage' && (
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-navy-900">Guarantee & Standard Sections</h2>
          <label className="block text-sm font-medium">Guarantee Heading<input className="input mt-1" value={cur.guaranteeHeading || ''} onChange={(e) => setPageField('guaranteeHeading', e.target.value)} /></label>
          <label className="block text-sm font-medium">Guarantee Text<textarea className="input mt-1" rows={3} value={cur.guaranteeText || ''} onChange={(e) => setPageField('guaranteeText', e.target.value)} /></label>
          <label className="block text-sm font-medium">Checklist Section Heading<input className="input mt-1" value={cur.standardHeading || ''} onChange={(e) => setPageField('standardHeading', e.target.value)} /></label>
          <label className="block text-sm font-medium">Checklist Section Subtitle<input className="input mt-1" value={cur.standardSub || ''} onChange={(e) => setPageField('standardSub', e.target.value)} /></label>
          <label className="block text-sm font-medium">Bottom CTA Heading<input className="input mt-1" value={cur.ctaHeading || ''} onChange={(e) => setPageField('ctaHeading', e.target.value)} /></label>
          <label className="block text-sm font-medium">Bottom CTA Subtitle<input className="input mt-1" value={cur.ctaSub || ''} onChange={(e) => setPageField('ctaSub', e.target.value)} /></label>
        </div>
      )}

      {selectedPage === 'pricingPage' && (
        <div className="space-y-4">
          {(cur.plans || []).map((plan, idx) => (
            <div key={idx} className="card space-y-3">
              <h3 className="text-base font-bold text-navy-900">Package #{idx + 1}: {plan.name}</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold">Package Name<input className="input mt-1 !py-1.5" value={plan.name || ''} onChange={(e) => setPageField('plans', cur.plans.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></label>
                <label className="block text-xs font-semibold">Highlight Badge<input className="input mt-1 !py-1.5" value={plan.badge || ''} onChange={(e) => setPageField('plans', cur.plans.map((x, i) => (i === idx ? { ...x, badge: e.target.value } : x)))} /></label>
              </div>
              <label className="block text-xs font-semibold">Summary<input className="input mt-1 !py-1.5" value={plan.summary || ''} onChange={(e) => setPageField('plans', cur.plans.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)))} /></label>
              <label className="block text-xs font-semibold">Quote Basis Note<input className="input mt-1 !py-1.5" value={plan.quoteBasis || ''} onChange={(e) => setPageField('plans', cur.plans.map((x, i) => (i === idx ? { ...x, quoteBasis: e.target.value } : x)))} /></label>
              <label className="block text-xs font-semibold">
                Included Features (one per line)
                <ControlledLinesField
                  rows={5}
                  value={plan.features}
                  onChange={(arr) => setPageField('plans', cur.plans.map((x, i) => (i === idx ? { ...x, features: arr } : x)))}
                />
              </label>
            </div>
          ))}
          <div className="card space-y-3">
            <h3 className="text-base font-bold text-navy-900">Commercial Callout Box</h3>
            <label className="block text-sm font-medium">Heading<input className="input mt-1" value={cur.commercialHeading || ''} onChange={(e) => setPageField('commercialHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Description<textarea className="input mt-1" rows={2} value={cur.commercialDesc || ''} onChange={(e) => setPageField('commercialDesc', e.target.value)} /></label>
          </div>
        </div>
      )}

      {selectedPage === 'faqsPage' && (
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">General FAQs</h2>
            <button
              type="button"
              onClick={() => setPageField('generalFaqs', [...(cur.generalFaqs || []), { q: 'New question', a: 'Answer here' }])}
              className="btn btn-ghost !py-1.5 !px-3 text-xs inline-flex items-center gap-1"
            >
              <Plus size={14} /> Add FAQ
            </button>
          </div>
          <label className="block text-sm font-medium">Section Heading<input className="input mt-1" value={cur.generalHeading || ''} onChange={(e) => setPageField('generalHeading', e.target.value)} /></label>
          {(cur.generalFaqs || []).map((faq, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand">FAQ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => setPageField('generalFaqs', cur.generalFaqs.filter((_, i) => i !== idx))}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
              <input className="input !py-1.5 text-sm font-semibold" value={faq.q || ''} onChange={(e) => setPageField('generalFaqs', cur.generalFaqs.map((x, i) => (i === idx ? { ...x, q: e.target.value } : x)))} />
              <textarea className="input !py-1.5 text-xs" rows={2} value={faq.a || ''} onChange={(e) => setPageField('generalFaqs', cur.generalFaqs.map((x, i) => (i === idx ? { ...x, a: e.target.value } : x)))} />
            </div>
          ))}
        </div>
      )}

      {selectedPage === 'reviewsPage' && (
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-navy-900">Feedback Policy Card</h2>
          <label className="block text-sm font-medium">Heading<input className="input mt-1" value={cur.policyHeading || ''} onChange={(e) => setPageField('policyHeading', e.target.value)} /></label>
          <label className="block text-sm font-medium">Policy Description<textarea className="input mt-1" rows={3} value={cur.policyText || ''} onChange={(e) => setPageField('policyText', e.target.value)} /></label>
        </div>
      )}

      {selectedPage === 'contactPage' && (
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-navy-900">Contact Page Cards & Form Heading</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-sm font-medium">Direct Info Heading<input className="input mt-1" value={cur.infoHeading || ''} onChange={(e) => setPageField('infoHeading', e.target.value)} /></label>
            <label className="block text-sm font-medium">Form Heading<input className="input mt-1" value={cur.formHeading || ''} onChange={(e) => setPageField('formHeading', e.target.value)} /></label>
          </div>
          <label className="block text-sm font-medium">Direct Info Subtext<input className="input mt-1" value={cur.infoSub || ''} onChange={(e) => setPageField('infoSub', e.target.value)} /></label>
          <label className="block text-sm font-medium">Response Badge Title<input className="input mt-1" value={cur.responseHeading || ''} onChange={(e) => setPageField('responseHeading', e.target.value)} /></label>
          <label className="block text-sm font-medium">Response Badge Text<textarea className="input mt-1" rows={2} value={cur.responseText || ''} onChange={(e) => setPageField('responseText', e.target.value)} /></label>
        </div>
      )}

      {(selectedPage === 'privacyPage' || selectedPage === 'termsPage') && (
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">Document Sections</h2>
            <button
              type="button"
              onClick={() => setPageField('sections', [...(cur.sections || []), { heading: 'New Section', body: 'Details here.' }])}
              className="btn btn-ghost !py-1.5 !px-3 text-xs inline-flex items-center gap-1"
            >
              <Plus size={14} /> Add Section
            </button>
          </div>
          {(cur.sections || []).map((sec, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand">Section #{idx + 1}</span>
                <button type="button" onClick={() => setPageField('sections', cur.sections.filter((_, i) => i !== idx))} className="text-xs text-red-600 hover:underline">
                  Remove
                </button>
              </div>
              <input className="input !py-1.5 text-sm font-semibold" value={sec.heading || ''} onChange={(e) => setPageField('sections', cur.sections.map((x, i) => (i === idx ? { ...x, heading: e.target.value } : x)))} />
              <textarea className="input !py-1.5 text-xs" rows={3} value={sec.body || ''} onChange={(e) => setPageField('sections', cur.sections.map((x, i) => (i === idx ? { ...x, body: e.target.value } : x)))} />
            </div>
          ))}
        </div>
      )}
    </form>
  );
}

// -------------------------------------------------------------
// MEDIA LIBRARY (DEVICE UPLOAD + CLOUDINARY/FALLBACK + BUILTIN GALLERY)
// -------------------------------------------------------------
export function MediaLibrary() {
  const [assets, setAssets] = useState([]);
  const [statusInfo, setStatusInfo] = useState(null);
  const [backendSupported, setBackendSupported] = useState(true);
  const [sectionFilter, setSectionFilter] = useState('all');
  const [uploadForm, setUploadForm] = useState({ title: '', alt: '', section: 'services' });
  const [previewUrl, setPreviewUrl] = useState('');
  const [pendingFile, setPendingFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [msg, setMsg] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [replacingId, setReplacingId] = useState(null);

  const [liveItems, setLiveItems] = useState([]);

  const load = useCallback(async () => {
    try {
      const [stRes, svcsRes, areasRes, blogsRes, galRes] = await Promise.all([
        api.get('/admin/settings').catch(() => ({ data: {} })),
        api.get('/admin/services').catch(() => ({ data: [] })),
        api.get('/admin/areas').catch(() => ({ data: [] })),
        api.get('/admin/blog').catch(() => ({ data: [] })),
        api.get('/admin/gallery').catch(() => ({ data: [] })),
      ]);
      const st = stRes.data || {};
      const ov = {};
      for (const g of galRes.data || []) {
        if (g.serviceSlug === '__cms_override__' && g.areaSlug && g.status !== 'archived') {
          ov[g.areaSlug] = g;
        }
      }
      const hc = st.homeContent || {};
      const ab = st.aboutContent || {};
      const items = [
        {
          _id: 'live-hero',
          title: 'Homepage Hero Banner',
          alt: ov.homeHero?.alt || hc.heroImageAlt || 'Homepage hero',
          url: ov.homeHero?.image || hc.heroImage || '/images/hero-home.jpg',
          section: 'hero',
          provider: 'mongodb',
          usedIn: ['Homepage Hero'],
          builtin: true,
        },
        {
          _id: 'live-about-team',
          title: 'About Us Team Photo',
          alt: ov.aboutTeam?.alt || ab.teamImageAlt || 'About team',
          url: ov.aboutTeam?.image || ab.teamImage || '/images/cleaning-team.jpg',
          section: 'about',
          provider: 'mongodb',
          usedIn: ['About Page'],
          builtin: true,
        },
        {
          _id: 'live-about-eq1',
          title: 'About Equipment 1',
          alt: ov.aboutEq1?.alt || ab.equipmentImage1Alt || 'Equipment 1',
          url: ov.aboutEq1?.image || ab.equipmentImage1 || '/images/equipment-hepa.jpg',
          section: 'about',
          provider: 'mongodb',
          usedIn: ['About Page'],
          builtin: true,
        },
        {
          _id: 'live-about-eq2',
          title: 'About Equipment 2',
          alt: ov.aboutEq2?.alt || ab.equipmentImage2Alt || 'Equipment 2',
          url: ov.aboutEq2?.image || ab.equipmentImage2 || '/images/equipment-supplies.jpg',
          section: 'about',
          provider: 'mongodb',
          usedIn: ['About Page'],
          builtin: true,
        },
        ...(svcsRes.data || [])
          .filter((x) => x.status !== 'archived' && x.heroImage)
          .map((x) => ({
            _id: `svc_${x._id}`,
            title: x.name,
            alt: x.heroImageAlt || x.name,
            url: x.heroImage,
            section: 'services',
            provider: 'mongodb',
            usedIn: [`Service: ${x.name}`],
            builtin: true,
          })),
        ...(areasRes.data || [])
          .filter((x) => x.status !== 'archived' && x.heroImage)
          .map((x) => ({
            _id: `area_${x._id}`,
            title: x.name,
            alt: x.heroImageAlt || x.name,
            url: x.heroImage,
            section: 'areas',
            provider: 'mongodb',
            usedIn: [`Location: ${x.name}`],
            builtin: true,
          })),
        ...(blogsRes.data || [])
          .filter((x) => x.status !== 'archived' && x.heroImage)
          .map((x) => ({
            _id: `blog_${x._id}`,
            title: x.title,
            alt: x.heroImageAlt || x.title,
            url: x.heroImage,
            section: 'blog',
            provider: 'mongodb',
            usedIn: [`Blog: ${x.title}`],
            builtin: true,
          })),
        ...(galRes.data || [])
          .filter((x) => x.status !== 'archived' && x.image && !String(x.serviceSlug || '').startsWith('__cms_'))
          .map((x) => ({
            _id: `gal_${x._id}`,
            docId: x._id,
            sourceKind: 'gallery',
            title: x.caption || x.alt || 'Gallery Photo',
            alt: x.alt || x.caption || '',
            url: x.image,
            section: 'gallery',
            provider: 'mongodb',
            usedIn: ['Website Gallery'],
          })),
      ];
      setLiveItems(items);
    } catch {
      setLiveItems([]);
    }

    try {
      const [mRes, sRes] = await Promise.all([api.get('/admin/media'), api.get('/admin/media/status')]);
      setAssets(Array.isArray(mRes.data) ? mRes.data : []);
      setStatusInfo(sRes.data || null);
      setBackendSupported(true);
    } catch (er) {
      if (er.response?.status === 404) {
        setBackendSupported(false);
        setAssets([]);
        setStatusInfo(null);
      } else {
        setMsg({ type: 'err', text: 'Failed to load Media Library.' });
      }
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function onFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|png|webp|avif|ico|heic)$/i.test(file.name)) {
      setMsg({ type: 'err', text: 'Please select a valid image file.' });
      return;
    }
    setPendingFile(file);
    setUploadForm((f) => ({
      ...f,
      title: f.title || file.name.replace(/\.[^.]+$/, ''),
      alt: f.alt || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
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

    try {
      const compressed = await prepareUploadFile(pendingFile);
      if (compressed.size > MAX_UPLOAD_BYTES) {
        setMsg({ type: 'err', text: 'File exceeds 8 MB maximum upload limit even after compression.' });
        return;
      }

      const fd = new FormData();
      fd.append('image', compressed);
      fd.append('title', uploadForm.title);
      fd.append('alt', uploadForm.alt);
      fd.append('section', normalizeSection(uploadForm.section));

      let uploadedUrl = '';
      let savedLocation = 'Gallery';
      if (backendSupported) {
        try {
          const res = await api.post('/admin/media/upload', fd, {
            onUploadProgress: (ev) => {
              if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100));
            },
          });
          uploadedUrl = res.data?.url || res.data?.asset?.url || '';
        } catch (upErr) {
          if (upErr.response?.status !== 404) throw upErr;
        }
      }

      const sec = normalizeSection(uploadForm.section);
      if (!uploadedUrl) {
        setProgress(50);
        uploadedUrl = await fileToCompressedDataUrl(compressed);
      }

      if (sec === 'hero') {
        const stRes = await api.get('/admin/settings');
        const hc = { ...(stRes.data?.homeContent || {}), heroImage: uploadedUrl };
        if (uploadForm.alt) hc.heroImageAlt = uploadForm.alt;
        const putRes = await api.put('/admin/settings', { homeContent: hc });
        if (putRes.data?.homeContent?.heroImage !== uploadedUrl) {
          await saveCmsSectionOverride('homeHero', uploadedUrl, uploadForm.alt || hc.heroImageAlt || 'Homepage hero');
        }
        savedLocation = 'Homepage Hero';
      } else if (sec === 'about') {
        const stRes = await api.get('/admin/settings');
        const ab = { ...(stRes.data?.aboutContent || {}), teamImage: uploadedUrl };
        if (uploadForm.alt) ab.teamImageAlt = uploadForm.alt;
        const putRes = await api.put('/admin/settings', { aboutContent: ab });
        if (putRes.data?.aboutContent?.teamImage !== uploadedUrl) {
          await saveCmsSectionOverride('aboutTeam', uploadedUrl, uploadForm.alt || ab.teamImageAlt || 'About Us team');
        }
        savedLocation = 'About Us Page';
      } else if (!backendSupported || sec === 'gallery') {
        await api.post('/admin/gallery', {
          caption: uploadForm.title || compressed.name.replace(/\.[^.]+$/, ''),
          alt: uploadForm.alt || uploadForm.title || 'Cleaning service photograph',
          image: uploadedUrl,
          status: 'published',
        });
        savedLocation = 'Website Gallery (Homepage & /gallery)';
      }

      setPendingFile(null);
      setPreviewUrl('');
      setUploadForm({ title: '', alt: '', section: uploadForm.section });
      setMsg({ type: 'ok', text: `Image saved permanently in MongoDB and published to ${savedLocation}!` });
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
      await api.put(`/admin/media/${id}`, { ...editDraft, section: normalizeSection(editDraft.section) });
      setEditingId(null);
      emitContentUpdated();
      setMsg({ type: 'ok', text: 'Image metadata updated.' });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Failed to update metadata.' });
    }
  }

  async function removeAsset(asset) {
    if (asset.builtin) return;
    const inUse = Array.isArray(asset.usedIn) && asset.usedIn.length > 0;
    const confirmed = confirm(inUse ? `This image is currently used in: ${asset.usedIn.join(', ')}. Delete anyway?` : 'Delete this image from storage and Media Library?');
    if (!confirmed) return;

    try {
      if (asset.sourceKind === 'gallery' && asset.docId) {
        await api.delete(`/admin/gallery/${asset.docId}?permanent=true`);
      } else {
        await api.delete(`/admin/media/${asset._id}${inUse ? '?force=true' : ''}`);
      }
      emitContentUpdated();
      setMsg({ type: 'ok', text: 'Image deleted.' });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || 'Failed to delete image.' });
    }
  }

  async function replaceCardImage(asset, rawFile) {
    if (!rawFile) return;
    setReplacingId(asset._id);
    setMsg(null);
    try {
      const file = await prepareUploadFile(rawFile);
      let newUrl = '';
      let updatedCount = 0;

      if (backendSupported) {
        try {
          const fd = new FormData();
          fd.append('image', file);
          fd.append('title', asset.title || file.name.replace(/\.[^.]+$/, ''));
          fd.append('alt', asset.alt || asset.title || '');
          fd.append('section', normalizeSection(asset.section));
          const upRes = await api.post('/admin/media/upload', fd);
          newUrl = upRes.data?.url || '';
          if (newUrl) {
            const repRes = await api.post('/admin/media/replace-usage', {
              oldUrl: asset.url,
              newUrl,
              newAlt: asset.alt || '',
            });
            updatedCount = repRes.data?.updatedCount || 0;
          }
        } catch (upErr) {
          if (upErr.response?.status !== 404) throw upErr;
          newUrl = '';
        }
      }

      if (!newUrl) {
        newUrl = await fileToCompressedDataUrl(file);
        const [stRes, svcsRes, areasRes, blogsRes, galRes] = await Promise.all([
          api.get('/admin/settings'),
          api.get('/admin/services'),
          api.get('/admin/areas'),
          api.get('/admin/blog'),
          api.get('/admin/gallery'),
        ]);
        const s = stRes.data || {};
        const hc = { ...(s.homeContent || {}) };
        const ab = { ...(s.aboutContent || {}) };
        const settingsPatch = {};
        if ((s.logo || '/images/ritesh-logo.png') === asset.url) { settingsPatch.logo = newUrl; updatedCount++; }
        if ((s.favicon || '/favicon.png') === asset.url) { settingsPatch.favicon = newUrl; updatedCount++; }
        if ((s.defaultOgImage || '/images/hero-home.jpg') === asset.url) { settingsPatch.defaultOgImage = newUrl; updatedCount++; }
        if ((hc.heroImage || '/images/hero-home.jpg') === asset.url) { hc.heroImage = newUrl; settingsPatch.homeContent = hc; updatedCount++; }
        if ((ab.teamImage || '/images/cleaning-team.jpg') === asset.url) { ab.teamImage = newUrl; settingsPatch.aboutContent = ab; updatedCount++; }
        if ((ab.equipmentImage1 || '/images/equipment-hepa.jpg') === asset.url) { ab.equipmentImage1 = newUrl; settingsPatch.aboutContent = ab; updatedCount++; }
        if ((ab.equipmentImage2 || '/images/equipment-supplies.jpg') === asset.url) { ab.equipmentImage2 = newUrl; settingsPatch.aboutContent = ab; updatedCount++; }
        if (Object.keys(settingsPatch).length > 0) {
          const putRes = await api.put('/admin/settings', settingsPatch);
          if (settingsPatch.homeContent?.heroImage && putRes.data?.homeContent?.heroImage !== settingsPatch.homeContent.heroImage) {
            await saveCmsSectionOverride('homeHero', newUrl, asset.alt || 'Homepage hero');
          }
          if (settingsPatch.aboutContent?.teamImage && putRes.data?.aboutContent?.teamImage !== settingsPatch.aboutContent.teamImage) {
            await saveCmsSectionOverride('aboutTeam', newUrl, asset.alt || 'About Us team');
          }
          if (settingsPatch.aboutContent?.equipmentImage1 && putRes.data?.aboutContent?.equipmentImage1 !== settingsPatch.aboutContent.equipmentImage1) {
            await saveCmsSectionOverride('aboutEq1', newUrl, asset.alt || 'About equipment 1');
          }
          if (settingsPatch.aboutContent?.equipmentImage2 && putRes.data?.aboutContent?.equipmentImage2 !== settingsPatch.aboutContent.equipmentImage2) {
            await saveCmsSectionOverride('aboutEq2', newUrl, asset.alt || 'About equipment 2');
          }
        }

        const updates = [];
        for (const item of svcsRes.data || []) {
          if (item.heroImage === asset.url) {
            updates.push(api.put(`/admin/services/${item._id}`, { ...item, heroImage: newUrl }));
            updatedCount++;
          }
        }
        for (const item of areasRes.data || []) {
          if (item.heroImage === asset.url) {
            updates.push(api.put(`/admin/areas/${item._id}`, { ...item, heroImage: newUrl }));
            updatedCount++;
          }
        }
        for (const item of blogsRes.data || []) {
          if (item.heroImage === asset.url) {
            updates.push(api.put(`/admin/blog/${item._id}`, { ...item, heroImage: newUrl }));
            updatedCount++;
          }
        }
        for (const item of galRes.data || []) {
          if (item.image === asset.url) {
            updates.push(api.put(`/admin/gallery/${item._id}`, { ...item, image: newUrl }));
            updatedCount++;
          }
        }
        if (updates.length) await Promise.all(updates);
      }

      if (updatedCount === 0) {
        throw new Error('Could not find any matching website section to update for this image.');
      }

      emitContentUpdated();
      setMsg({
        type: 'ok',
        text: `Replaced "${asset.title}" permanently on the live website (${updatedCount} section(s) updated)!`,
      });
      await load();
    } catch (er) {
      setMsg({ type: 'err', text: er.response?.data?.error || er.message || 'Failed to replace image.' });
    } finally {
      setReplacingId(null);
    }
  }

  const sectionEditPath = (sec) => {
    if (sec === 'services') return '/admin/services';
    if (sec === 'areas') return '/admin/areas';
    if (sec === 'blog') return '/admin/blog';
    if (sec === 'gallery') return '/admin/gallery';
    if (sec === 'brand') return '/admin/settings';
    return '/admin/sections';
  };

  const allItems = [...assets, ...liveItems];
  const filtered = sectionFilter === 'all' ? allItems : allItems.filter((a) => a.section === sectionFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Media & Image Library</h1>
          <p className="text-xs text-slate-500 mt-0.5">Upload images directly from phone, tablet, or desktop, or copy/assign built-in cleaning photos.</p>
        </div>
        <button type="button" onClick={load} className="btn btn-ghost text-xs inline-flex items-center gap-1.5">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Upload Box */}
      <form onSubmit={handleUpload} className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Upload Image from Your Device</h2>
        <div className="grid gap-4 md:grid-cols-12 items-start">
          <div className="md:col-span-4 space-y-3">
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center cursor-pointer hover:border-brand transition">
              <Upload size={26} className="text-brand mb-2" />
              <span className="text-xs font-bold text-navy-900">{pendingFile ? pendingFile.name : 'Tap or click to choose image'}</span>
              <span className="text-[11px] text-slate-500 mt-1">Phone camera, gallery, tablet, or PC</span>
              <input type="file" className="sr-only" accept="image/*" onChange={onFileSelect} />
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
                  {MEDIA_SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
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
                  onClick={() => {
                    setPendingFile(null);
                    setPreviewUrl('');
                  }}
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
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
            msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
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
            {sec} ({sec === 'all' ? allItems.length : allItems.filter((x) => x.section === sec).length})
          </button>
        ))}
      </div>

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
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-md bg-navy-900/80 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {a.section} · {a.provider}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input className="input !py-1.5 text-xs" placeholder="Title" value={editDraft.title || ''} onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))} />
                      <input className="input !py-1.5 text-xs" placeholder="Alt text" value={editDraft.alt || ''} onChange={(e) => setEditDraft((d) => ({ ...d, alt: e.target.value }))} />
                      <select className="input !py-1.5 text-xs capitalize" value={editDraft.section || 'other'} onChange={(e) => setEditDraft((d) => ({ ...d, section: e.target.value }))}>
                        {MEDIA_SECTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => saveMeta(a._id)} className="btn btn-primary !py-1 !px-3 text-xs">
                          Save
                        </button>
                        <button type="button" onClick={() => setEditingId(null)} className="btn btn-ghost !py-1 !px-3 text-xs">
                          Cancel
                        </button>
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

              <div className="border-t border-slate-100 px-4 py-2.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1 font-semibold text-brand cursor-pointer hover:underline">
                    <Upload size={13} />
                    <span>{replacingId === a._id ? 'Replacing…' : 'Replace Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={replacingId === a._id}
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) replaceCardImage(a, f);
                      }}
                    />
                  </label>
                  <Link to={sectionEditPath(a.section)} className="font-semibold text-navy-900 hover:text-brand hover:underline">
                    Edit Text
                  </Link>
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
                    {copiedId === a._id ? 'Copied' : 'URL'}
                  </button>
                </div>
                {!a.builtin && (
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
                    <button type="button" onClick={() => removeAsset(a)} className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline">
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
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
  ['logo', 'Website Logo', 'image', 'brand'],
  ['logoAlt', 'Logo Alt Text'],
  ['favicon', 'Favicon Image (PNG/WebP/ICO)', 'image', 'brand'],
  ['defaultOgImage', 'Default Social Share Image', 'image', 'brand'],
  ['footerDescription', 'Footer About Paragraph', 'area'],
  ['footerBadge', 'Footer Trust Badge Text'],
  ['copyrightText', 'Footer Copyright Text (optional)'],
  ['homeMetaTitle', 'Homepage SEO Title'],
  ['homeMetaDescription', 'Homepage SEO Meta Description', 'area'],
];

export function Settings() {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [videoUploadingIdx, setVideoUploadingIdx] = useState(null);

  useEffect(() => {
    api.get('/admin/settings').then((r) => setS(r.data));
  }, []);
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
        <button disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>

      {msg && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
            msg.type === 'err' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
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
            <input className="input mt-1" value={s.social?.[k] || ''} onChange={nest('social', k)} placeholder="https://..." />
          </label>
        ))}
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Analytics & Search Verification</h2>
        <label className="block text-sm font-medium">
          GA4 measurement ID (G-XXXXXXX)
          <input className="input mt-1" value={s.analytics?.ga4Id || ''} onChange={nest('analytics', 'ga4Id')} />
        </label>
        <label className="block text-sm font-medium">
          Search Console verification token
          <input className="input mt-1" value={s.analytics?.gscVerification || ''} onChange={nest('analytics', 'gscVerification')} />
        </label>
      </div>

      <button disabled={saving} className="btn btn-primary">
        {saving ? 'Saving…' : 'Save & Publish Settings'}
      </button>
    </form>
  );
}

export const resourceNames = Object.keys(RES);

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="sections" element={<SectionsEditor />} />
        <Route path="videos" element={<SectionsEditor initialTab="videos" />} />
        <Route path="pages" element={<PagesEditor />} />
        <Route path="media" element={<MediaLibrary />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="seo" element={<SeoAudit />} />
        <Route path="settings" element={<Settings />} />
        {resourceNames.map((n) => <Route key={n} path={n} element={<Resource name={n} />} />)}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
