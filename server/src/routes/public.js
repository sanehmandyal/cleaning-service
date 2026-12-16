import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Service, ServiceArea, BlogPost, Enquiry, Testimonial, GalleryItem, MediaAsset } from '../models/index.js';
import { validate, enquirySchema } from '../middleware/index.js';
import { getSettings } from '../utils/settings.js';
import { servicesData, areasData, blogData } from '../utils/initialData.js';

const r = Router();

// Strict cache prevention on dynamic CMS JSON so mobile, tablet & desktop devices stay synced
r.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    'Surrogate-Control': 'no-store',
  });
  next();
});

const pub = { status: 'published' };
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

r.get('/version', wrap(async (_q, res) => {
  const s = await getSettings();
  res.json({ contentVersion: s.contentVersion || 1, updatedAt: s.updatedAt });
}));

r.get('/settings', wrap(async (_q, res) => {
  const s = (await getSettings()).toObject();
  delete s.analytics?.gscVerification; // not needed client-side beyond head injection
  res.set('X-Content-Version', String(s.contentVersion || 1));
  res.json(s);
}));

r.get('/services', wrap(async (_q, res) => {
  const total = await Service.countDocuments();
  if (total === 0) {
    try { await Service.insertMany(servicesData); } catch { /* ignore */ }
  }
  const list = await Service.find(pub).sort({ sortOrder: 1, name: 1 }).lean();
  return res.json(list);
}));

r.get('/services/:slug', wrap(async (q, res) => {
  const d = await Service.findOne({ slug: q.params.slug, ...pub }).lean();
  if (d) return res.json(d);
  const total = await Service.countDocuments();
  if (total === 0) {
    const fallback = servicesData.find((s) => s.slug === q.params.slug);
    if (fallback) return res.json(fallback);
  }
  res.status(404).json({ error: 'Not found' });
}));

r.get('/areas', wrap(async (_q, res) => {
  const total = await ServiceArea.countDocuments();
  if (total === 0) {
    try { await ServiceArea.insertMany(areasData); } catch { /* ignore */ }
  }
  const list = await ServiceArea.find(pub).sort({ sortOrder: 1, name: 1 }).lean();
  return res.json(list);
}));

r.get('/areas/:slug', wrap(async (q, res) => {
  const d = await ServiceArea.findOne({ slug: q.params.slug, ...pub }).lean();
  if (d) return res.json(d);
  const total = await ServiceArea.countDocuments();
  if (total === 0) {
    const fallback = areasData.find((a) => a.slug === q.params.slug);
    if (fallback) return res.json(fallback);
  }
  res.status(404).json({ error: 'Not found' });
}));

r.get('/blog', wrap(async (_q, res) => {
  const total = await BlogPost.countDocuments();
  if (total === 0) {
    try { await BlogPost.insertMany(blogData); } catch { /* ignore */ }
  }
  const list = await BlogPost.find({ ...pub, publishedAt: { $lte: new Date() } }).sort({ publishedAt: -1 }).select('-content').lean();
  return res.json(list);
}));

r.get('/blog/:slug', wrap(async (q, res) => {
  const d = await BlogPost.findOne({ slug: q.params.slug, ...pub, publishedAt: { $lte: new Date() } }).lean();
  if (d) return res.json(d);
  const total = await BlogPost.countDocuments();
  if (total === 0) {
    const fallback = blogData.find((b) => b.slug === q.params.slug);
    if (fallback) return res.json(fallback);
  }
  res.status(404).json({ error: 'Not found' });
}));

// Permanent public image endpoint for MongoDB-stored media assets
r.get('/media/:id', wrap(async (q, res) => {
  const asset = await MediaAsset.findById(q.params.id).select('+data contentType').lean();
  if (!asset || !asset.data) return res.status(404).send('Not found');
  const buf = Buffer.isBuffer(asset.data) ? asset.data : Buffer.from(asset.data.buffer || asset.data);
  res.set({
    'Content-Type': asset.contentType || 'image/jpeg',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Pragma': '',
    'Expires': '',
  });
  res.send(buf);
}));

// Only genuine, consented testimonials are public
r.get('/testimonials', wrap(async (_q, res) => res.json(await Testimonial.find({ ...pub, consentGiven: true }).sort({ createdAt: -1 }).lean())));
r.get('/gallery', wrap(async (_q, res) => res.json(await GalleryItem.find(pub).sort({ createdAt: -1 }).lean())));

const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
r.post('/enquiries', formLimiter, validate(enquirySchema), wrap(async (q, res) => {
  const { website, ...data } = q.body;
  if (website) return res.status(201).json({ ok: true }); // bot honeypot: silently drop
  const doc = await Enquiry.create(data);
  res.status(201).json({ ok: true, id: doc._id });
}));

export default r;
