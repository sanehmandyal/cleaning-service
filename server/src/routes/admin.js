import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  User,
  Service,
  ServiceArea,
  BlogPost,
  Enquiry,
  Testimonial,
  GalleryItem,
  SiteSettings,
  BacklinkProspect,
  Citation,
  OutreachActivity,
  SeoTask,
  Redirect,
  AuditLog,
  MediaAsset,
} from '../models/index.js';
import { requireAuth, signToken, validate, loginSchema, slugify } from '../middleware/index.js';
import { seoAudit } from '../utils/audit.js';
import { getSettings, bumpContentVersion, deepMergeDefaults } from '../utils/settings.js';
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary,
  saveToLocalDisk,
  removeLocalFile,
} from '../utils/cloudinary.js';

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const log = (req, action, entity, entityId) =>
  AuditLog.create({ user: req.user?.email, action, entity, entityId: String(entityId || '') }).catch(() => {});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
});

export const auth = Router();
auth.post('/login', loginLimiter, validate(loginSchema), wrap(async (req, res) => {
  const reqEmail = req.body.email.toLowerCase().trim();
  const user = await User.findOne({ email: reqEmail });
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ token: signToken(user), user: { email: user.email, name: user.name, role: user.role } });
}));
auth.get('/me', requireAuth(), (req, res) => res.json(req.user));

const admin = Router();
admin.use(requireAuth());
admin.use((_req, res, next) => {
  res.set({ 'Cache-Control': 'no-store, no-cache, must-revalidate', Pragma: 'no-cache' });
  next();
});

// ---- generic CRUD (targeted updates; archive OR permanent delete for content) ----
const resources = {
  services: { M: Service, slugFrom: 'name', archiveOnDelete: true, sort: { sortOrder: 1, updatedAt: -1 } },
  areas: { M: ServiceArea, slugFrom: 'name', archiveOnDelete: true, sort: { sortOrder: 1, updatedAt: -1 } },
  blog: { M: BlogPost, slugFrom: 'title', archiveOnDelete: true, sort: { publishedAt: -1, updatedAt: -1 } },
  testimonials: { M: Testimonial, archiveOnDelete: true },
  gallery: { M: GalleryItem, archiveOnDelete: true },
  backlinks: { M: BacklinkProspect },
  citations: { M: Citation },
  outreach: { M: OutreachActivity },
  seotasks: { M: SeoTask },
  redirects: { M: Redirect },
};

function sanitize(key, body, isCreate) {
  const b = { ...body };
  delete b._id; delete b.createdAt; delete b.updatedAt; delete b.__v;
  for (const field of ['name', 'title', 'summary', 'excerpt', 'priceNote', 'heroImage', 'heroImageAlt', 'image', 'alt', 'caption', 'ogTitle', 'ogDescription', 'ogImage']) {
    if (typeof b[field] === 'string') b[field] = b[field].trim();
  }
  if (b.sortOrder !== undefined) b.sortOrder = Math.max(0, Number(b.sortOrder) || 0);
  for (const arrField of ['inclusions', 'suitableFor', 'process', 'relatedServices', 'areas', 'services', 'nearbyAreas', 'secondaryKeywords']) {
    if (Array.isArray(b[arrField])) {
      b[arrField] = [...new Set(b[arrField].map((x) => String(x || '').trim()).filter(Boolean))];
    }
  }
  if (Array.isArray(b.faqs)) {
    b.faqs = b.faqs
      .filter((f) => f && String(f.q || '').trim() && String(f.a || '').trim())
      .map((f) => ({ q: String(f.q).trim(), a: String(f.a).trim() }));
  }
  if (key === 'gallery' && b.image && !b.alt) {
    b.alt = b.caption || 'Cleaning project photograph';
  }
  const cfg = resources[key];
  if (cfg.slugFrom) {
    if (b.slug) b.slug = slugify(b.slug);
    else if (isCreate && b[cfg.slugFrom]) b.slug = slugify(b[cfg.slugFrom]);
  }
  if (key === 'testimonials' && b.status === 'published' && b.consentGiven !== true) {
    const e = new Error('Cannot publish a testimonial without recorded customer consent'); e.status = 400; throw e;
  }
  if (key === 'backlinks') {
    if (b.status === 'verified-live') {
      if (!b.linkUrl) { const e = new Error('Link URL required to mark a backlink verified-live'); e.status = 400; throw e; }
      b.verifiedAt = b.verifiedAt || new Date();
    }
  }
  if (key === 'citations' && b.status === 'verified-live') b.verifiedAt = b.verifiedAt || new Date();
  if (key === 'blog' && b.status === 'published' && !b.publishedAt) b.publishedAt = new Date();
  return b;
}

for (const [key, cfg] of Object.entries(resources)) {
  const { M } = cfg;
  admin.get(`/${key}`, wrap(async (_q, res) => res.json(await M.find().sort(cfg.sort || { updatedAt: -1 }).lean())));
  admin.get(`/${key}/:id`, wrap(async (q, res) => {
    const d = await M.findById(q.params.id).lean();
    d ? res.json(d) : res.status(404).json({ error: 'Not found' });
  }));
  admin.post(`/${key}`, wrap(async (q, res) => {
    const d = await M.create(sanitize(key, q.body, true));
    log(q, 'create', key, d._id);
    await bumpContentVersion();
    res.status(201).json(d);
  }));
  admin.put(`/${key}/:id`, wrap(async (q, res) => {
    const d = await M.findByIdAndUpdate(q.params.id, { $set: sanitize(key, q.body, false) }, { new: true, runValidators: true });
    if (!d) return res.status(404).json({ error: 'Not found' });
    log(q, 'update', key, d._id);
    await bumpContentVersion();
    res.json(d);
  }));
  admin.delete(`/${key}/:id`, requireAuth(['admin']), wrap(async (q, res) => {
    const permanent = q.query.permanent === 'true';
    if (cfg.archiveOnDelete && !permanent) {
      const d = await M.findByIdAndUpdate(q.params.id, { $set: { status: 'archived' } }, { new: true });
      if (!d) return res.status(404).json({ error: 'Not found' });
      log(q, 'archive', key, d._id);
      await bumpContentVersion();
      return res.json({ archived: true });
    }
    const delDoc = await M.findByIdAndDelete(q.params.id);
    if (!delDoc) return res.status(404).json({ error: 'Not found' });
    log(q, 'delete', key, q.params.id);
    await bumpContentVersion();
    res.json({ deleted: true });
  }));
}

// ---- enquiries / bookings ----
admin.get('/enquiries', wrap(async (q, res) => {
  const f = {};
  if (q.query.status) f.status = String(q.query.status);
  if (q.query.type) f.type = String(q.query.type);
  if (q.query.q) {
    const rx = new RegExp(String(q.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    f.$or = [{ name: rx }, { phone: rx }, { email: rx }];
  }
  res.json(await Enquiry.find(f).sort({ createdAt: -1 }).limit(500).lean());
}));
admin.patch('/enquiries/:id', wrap(async (q, res) => {
  const upd = {};
  if (q.body.status) upd.$set = { status: String(q.body.status) };
  if (q.body.note) upd.$push = { notes: { text: String(q.body.note).slice(0, 1000), by: q.user.email } };
  const d = await Enquiry.findByIdAndUpdate(q.params.id, upd, { new: true, runValidators: true });
  d ? res.json(d) : res.status(404).json({ error: 'Not found' });
}));
admin.get('/enquiries-export.csv', requireAuth(['admin']), wrap(async (_q, res) => {
  const rows = await Enquiry.find().sort({ createdAt: -1 }).lean();
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  const head = ['createdAt', 'type', 'status', 'name', 'phone', 'email', 'serviceSlug', 'areaSlug', 'message'];
  res.type('text/csv').send([head.join(','), ...rows.map((r) => head.map((h) => esc(r[h])).join(','))].join('\n'));
}));

const optStr = (max) => z.string().trim().max(max).nullish();
const settingsUpdateSchema = z.object({
  businessName: optStr(160),
  tagline: optStr(300),
  businessDescription: optStr(1500),
  phone: optStr(40),
  whatsapp: optStr(40),
  email: optStr(200),
  addressLine: optStr(300),
  serviceLocationsNote: optStr(300),
  openingHours: optStr(160),
  mapEmbedUrl: optStr(1000),
  logo: optStr(500),
  logoAlt: optStr(240),
  favicon: optStr(500),
  footerDescription: optStr(1000),
  footerBadge: optStr(200),
  copyrightText: optStr(300),
  defaultOgImage: optStr(500),
  homeMetaTitle: optStr(160),
  homeMetaDescription: optStr(320),
  social: z.record(optStr(500)).nullish(),
  analytics: z.object({
    ga4Id: optStr(40),
    gscVerification: optStr(200),
  }).partial().nullish(),
  homeContent: z.record(z.unknown()).nullish(),
  aboutContent: z.record(z.unknown()).nullish(),
  pagesContent: z.record(z.unknown()).nullish(),
});

// ---- settings & dynamic homepage/about/pages sections ----
admin.get('/settings', wrap(async (_q, res) => res.json(await getSettings())));
admin.put('/settings', requireAuth(['admin']), validate(settingsUpdateSchema), wrap(async (q, res) => {
  const b = { ...q.body };
  delete b._id; delete b.key; delete b.contentVersion; delete b.createdAt; delete b.updatedAt; delete b.__v;
  const currentDoc = await getSettings();
  const current = currentDoc.toObject ? currentDoc.toObject() : currentDoc;
  const merged = {
    ...b,
    ...(b.social ? { social: { ...(current.social || {}), ...b.social } } : {}),
    ...(b.analytics ? { analytics: { ...(current.analytics || {}), ...b.analytics } } : {}),
    ...(b.homeContent ? { homeContent: deepMergeDefaults(b.homeContent, current.homeContent || {}) } : {}),
    ...(b.aboutContent ? { aboutContent: deepMergeDefaults(b.aboutContent, current.aboutContent || {}) } : {}),
    ...(b.pagesContent ? { pagesContent: deepMergeDefaults(b.pagesContent, current.pagesContent || {}) } : {}),
  };
  const updated = await SiteSettings.findOneAndUpdate(
    { key: 'main' },
    { $set: merged, $inc: { contentVersion: 1 } },
    { new: true, upsert: true, runValidators: true }
  );
  log(q, 'update', 'settings', 'main');
  res.json(updated);
}));

// ---- dashboard + SEO audit ----
admin.get('/dashboard', wrap(async (_q, res) => {
  const [enq, newEnq, svc, area, post, bl, cit, mediaCount] = await Promise.all([
    Enquiry.countDocuments(), Enquiry.countDocuments({ status: 'new' }),
    Service.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ServiceArea.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    BlogPost.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    BacklinkProspect.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Citation.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    MediaAsset.countDocuments(),
  ]);
  const recent = await AuditLog.find().sort({ createdAt: -1 }).limit(10).lean();
  const byService = await Enquiry.aggregate([{ $match: { serviceSlug: { $ne: null } } }, { $group: { _id: '$serviceSlug', n: { $sum: 1 } } }, { $sort: { n: -1 } }]);
  res.json({ enquiries: { total: enq, new: newEnq }, services: svc, areas: area, posts: post, backlinks: bl, citations: cit, mediaCount, recent, byService });
}));
admin.get('/seo-audit', wrap(async (_q, res) => res.json(await seoAudit())));

// ---- Media & Cloud Storage Management (Cloudinary primary, local disk fallback) ----
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
const MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};
const uploadMem = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_q, f, cb) => (MIME[f.mimetype] ? cb(null, true) : cb(new Error('Only JPG, PNG, WebP, AVIF, or ICO images allowed'))),
});

const VALID_MEDIA_SECTIONS = new Set(['hero', 'services', 'gallery', 'areas', 'blog', 'about', 'brand', 'banners', 'transformations', 'other']);
function normalizeMediaSection(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'branding') return 'brand';
  if (s === 'general') return 'other';
  return VALID_MEDIA_SECTIONS.has(s) ? s : 'other';
}

async function handleImageUpload(req, { title, alt, section }) {
  if (!req.file) { const e = new Error('No image file received'); e.status = 400; throw e; }
  const useCloud = isCloudinaryConfigured();
  const cleanTitle = (title || path.parse(req.file.originalname || 'image').name || 'Uploaded image').slice(0, 160);
  const cleanAlt = (alt || cleanTitle).slice(0, 240);

  if (useCloud) {
    const stored = await uploadToCloudinary(req.file.buffer, req.file.mimetype, req.file.originalname);
    const asset = await MediaAsset.create({
      title: cleanTitle,
      alt: cleanAlt,
      url: stored.url,
      publicId: stored.publicId,
      section: normalizeMediaSection(section),
      provider: 'cloudinary',
      width: stored.width,
      height: stored.height,
      format: stored.format,
      bytes: stored.bytes,
      uploadedBy: req.user?.email,
    });
    await bumpContentVersion();
    return asset;
  }

  // Persistent MongoDB storage fallback (never relies on ephemeral server disk)
  const ext = MIME[req.file.mimetype] || '.jpg';
  const asset = new MediaAsset({
    title: cleanTitle,
    alt: cleanAlt,
    url: '',
    section: normalizeMediaSection(section),
    provider: 'mongodb',
    contentType: req.file.mimetype || 'image/jpeg',
    data: req.file.buffer,
    format: ext.replace('.', ''),
    bytes: req.file.buffer.length,
    uploadedBy: req.user?.email,
  });
  asset.url = `/api/public/media/${asset._id}`;
  await asset.save();
  await bumpContentVersion();
  const safeAsset = asset.toObject();
  delete safeAsset.data;
  return safeAsset;
}

async function computeMediaUsageMap() {
  const [services, areas, blogs, gallery, settings] = await Promise.all([
    Service.find({}, 'name slug heroImage').lean(),
    ServiceArea.find({}, 'name slug heroImage').lean(),
    BlogPost.find({}, 'title slug heroImage').lean(),
    GalleryItem.find({}, 'caption alt image').lean(),
    getSettings(),
  ]);
  const map = new Map();
  const add = (url, label) => {
    if (!url) return;
    if (!map.has(url)) map.set(url, []);
    map.get(url).push(label);
  };
  services.forEach((x) => add(x.heroImage, `Service: ${x.name}`));
  areas.forEach((x) => add(x.heroImage, `Area: ${x.name}`));
  blogs.forEach((x) => add(x.heroImage, `Blog: ${x.title}`));
  gallery.forEach((x) => add(x.image, `Gallery: ${x.caption || x.alt}`));
  add(settings.logo, 'Site Logo');
  add(settings.favicon, 'Site Favicon');
  add(settings.defaultOgImage, 'Default OG Image');
  add(settings.homeContent?.heroImage, 'Home Hero');
  add(settings.homeContent?.promoBanner?.image, 'Promo Banner');
  add(settings.homeContent?.commercialSection?.image, 'Commercial Section');
  (settings.homeContent?.transformations || []).forEach((t) => add(t.image, `Before/After: ${t.title}`));
  add(settings.aboutContent?.teamImage, 'About Team');
  add(settings.aboutContent?.equipmentImage1, 'About Equipment 1');
  add(settings.aboutContent?.equipmentImage2, 'About Equipment 2');
  return map;
}

admin.get('/media/status', wrap(async (_q, res) => {
  const configured = isCloudinaryConfigured();
  res.json({
    provider: configured ? 'cloudinary' : 'mongodb',
    configured,
    maxFileSizeMB: 8,
    allowedTypes: Object.keys(MIME),
  });
}));

admin.get('/media', wrap(async (q, res) => {
  const filter = {};
  if (q.query.section && q.query.section !== 'all') filter.section = String(q.query.section);
  const [assets, usage] = await Promise.all([
    MediaAsset.find(filter).sort({ createdAt: -1 }).lean(),
    computeMediaUsageMap(),
  ]);
  res.json(assets.map((a) => ({ ...a, usedIn: usage.get(a.url) || [] })));
}));

admin.post('/media/replace-usage', requireAuth(['admin']), wrap(async (q, res) => {
  const oldUrl = String(q.body?.oldUrl || '').trim();
  const newUrl = String(q.body?.newUrl || '').trim();
  const newAlt = typeof q.body?.newAlt === 'string' ? q.body.newAlt.trim().slice(0, 240) : '';
  if (!oldUrl || !newUrl) {
    const e = new Error('oldUrl and newUrl are required');
    e.status = 400;
    throw e;
  }

  let updatedCount = 0;
  const updSvc = await Service.updateMany({ heroImage: oldUrl }, { $set: { heroImage: newUrl, ...(newAlt ? { heroImageAlt: newAlt } : {}) } });
  updatedCount += updSvc.modifiedCount || 0;

  const updArea = await ServiceArea.updateMany({ heroImage: oldUrl }, { $set: { heroImage: newUrl, ...(newAlt ? { heroImageAlt: newAlt } : {}) } });
  updatedCount += updArea.modifiedCount || 0;

  const updBlog = await BlogPost.updateMany({ heroImage: oldUrl }, { $set: { heroImage: newUrl, ...(newAlt ? { heroImageAlt: newAlt } : {}) } });
  updatedCount += updBlog.modifiedCount || 0;

  const updGal = await GalleryItem.updateMany({ image: oldUrl }, { $set: { image: newUrl, ...(newAlt ? { alt: newAlt } : {}) } });
  updatedCount += updGal.modifiedCount || 0;

  const currentDoc = await getSettings();
  const s = currentDoc.toObject ? currentDoc.toObject() : currentDoc;
  const setObj = {};
  if (s.logo === oldUrl) setObj.logo = newUrl;
  if (s.favicon === oldUrl) setObj.favicon = newUrl;
  if (s.defaultOgImage === oldUrl) setObj.defaultOgImage = newUrl;
  if (s.homeContent?.heroImage === oldUrl) {
    setObj['homeContent.heroImage'] = newUrl;
    if (newAlt) setObj['homeContent.heroImageAlt'] = newAlt;
  }
  if (s.aboutContent?.teamImage === oldUrl) {
    setObj['aboutContent.teamImage'] = newUrl;
    if (newAlt) setObj['aboutContent.teamImageAlt'] = newAlt;
  }
  if (s.aboutContent?.equipmentImage1 === oldUrl) {
    setObj['aboutContent.equipmentImage1'] = newUrl;
    if (newAlt) setObj['aboutContent.equipmentImage1Alt'] = newAlt;
  }
  if (s.aboutContent?.equipmentImage2 === oldUrl) {
    setObj['aboutContent.equipmentImage2'] = newUrl;
    if (newAlt) setObj['aboutContent.equipmentImage2Alt'] = newAlt;
  }
  if (Object.keys(setObj).length > 0) {
    await SiteSettings.updateOne({ key: 'main' }, { $set: setObj });
    updatedCount += Object.keys(setObj).length;
  }

  await bumpContentVersion();
  log(q, 'replace-image', 'media', `${oldUrl} -> ${newUrl}`);
  res.json({ ok: true, updatedCount });
}));

admin.post('/media/upload', uploadMem.single('image'), wrap(async (q, res) => {
  const asset = await handleImageUpload(q, {
    title: q.body?.title,
    alt: q.body?.alt,
    section: q.body?.section,
  });
  log(q, 'upload', 'media', asset._id);
  res.status(201).json(asset);
}));

admin.put('/media/:id', wrap(async (q, res) => {
  const upd = {};
  if (typeof q.body.title === 'string') upd.title = q.body.title.trim().slice(0, 160);
  if (typeof q.body.alt === 'string') upd.alt = q.body.alt.trim().slice(0, 240);
  if (typeof q.body.section === 'string') upd.section = normalizeMediaSection(q.body.section);
  const d = await MediaAsset.findByIdAndUpdate(q.params.id, { $set: upd }, { new: true, runValidators: true });
  if (!d) return res.status(404).json({ error: 'Not found' });
  log(q, 'update', 'media', d._id);
  res.json(d);
}));

admin.delete('/media/:id', requireAuth(['admin']), wrap(async (q, res) => {
  const asset = await MediaAsset.findById(q.params.id);
  if (!asset) return res.status(404).json({ error: 'Not found' });

  const usage = await computeMediaUsageMap();
  const usedIn = usage.get(asset.url) || [];
  if (usedIn.length > 0 && q.query.force !== 'true') {
    return res.status(409).json({
      error: `Image is currently used in: ${usedIn.join(', ')}. Replace it there first or confirm force delete.`,
      usedIn,
    });
  }

  if (asset.provider === 'cloudinary' && asset.publicId) {
    await deleteFromCloudinary(asset.publicId).catch(() => {});
  } else if (asset.provider === 'local' && asset.filename) {
    removeLocalFile(asset.filename, uploadDir);
  }
  await MediaAsset.findByIdAndDelete(asset._id);
  log(q, 'delete', 'media', asset._id);
  await bumpContentVersion();
  res.json({ deleted: true });
}));

// Backward-compatible quick upload endpoint used by Field image pickers
admin.post('/upload', uploadMem.single('image'), wrap(async (q, res) => {
  const asset = await handleImageUpload(q, {
    title: q.body?.title,
    alt: q.body?.alt,
    section: q.body?.section || 'other',
  });
  log(q, 'upload', 'media', asset._id);
  res.status(201).json({ url: asset.url, asset });
}));

// ---- admin user creation (admin only) ----
admin.post('/users', requireAuth(['admin']), wrap(async (q, res) => {
  const { email, password, name, role } = q.body;
  if (!email || !password || password.length < 12) return res.status(400).json({ error: 'Email and a 12+ character password required' });
  const u = await User.create({ email, name, role: role === 'admin' ? 'admin' : 'editor', passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ id: u._id, email: u.email, role: u.role });
}));

export default admin;
