import { SiteSettings } from '../models/index.js';
import { defaultHomeContent, defaultAboutContent } from './defaultSiteSections.js';

function mergeDefaults(target = {}, defaults = {}) {
  const out = { ...defaults, ...(target || {}) };
  for (const key of Object.keys(defaults)) {
    const dv = defaults[key];
    const tv = target?.[key];
    if (dv && typeof dv === 'object' && !Array.isArray(dv)) {
      out[key] = mergeDefaults(tv && typeof tv === 'object' ? tv : {}, dv);
    } else if (tv === undefined || tv === null || (typeof tv === 'string' && tv.trim() === '' && key.endsWith('Image'))) {
      out[key] = dv;
    }
  }
  return out;
}

export async function getSettings() {
  let s = await SiteSettings.findOne({ key: 'main' });
  if (!s) {
    s = await SiteSettings.create({
      key: 'main',
      homeContent: defaultHomeContent,
      aboutContent: defaultAboutContent,
    });
    return s;
  }

  let dirty = false;
  if (!s.businessName || s.businessName.includes('placeholder')) {
    s.businessName = 'SparkleClean Pro';
    s.tagline = 'Premium Residential & Commercial Cleaning Services';
    s.phone = '+1 (800) 555-0199';
    s.whatsapp = '+18005550199';
    s.email = 'contact@sparklecleanpro.com';
    s.addressLine = 'Greater Metropolitan Area & Surrounding Suburbs';
    s.openingHours = 'Mon - Sat: 7:30 AM - 7:00 PM | Sun: 9:00 AM - 4:00 PM';
    s.logo = '/images/logo.svg';
    s.favicon = '/images/logo.svg';
    s.defaultOgImage = '/images/hero-home.jpg';
    s.homeMetaTitle = 'SparkleClean Pro | Trusted Home & Commercial Cleaning Services';
    s.homeMetaDescription = 'Top-rated, bonded & insured cleaning professionals. Residential, deep cleaning, move-in/out, and commercial cleaning with our 100% satisfaction guarantee.';
    s.social = {
      facebook: 'https://facebook.com',
      instagram: 'https://instagram.com',
      linkedin: 'https://linkedin.com',
      googleBusiness: 'https://maps.google.com',
    };
    dirty = true;
  }

  if (!s.homeContent || !s.homeContent.heroTitle || !Array.isArray(s.homeContent.transformations)) {
    s.homeContent = mergeDefaults(s.homeContent || {}, defaultHomeContent);
    s.markModified('homeContent');
    dirty = true;
  } else {
    const mergedHome = mergeDefaults(s.homeContent, defaultHomeContent);
    if (JSON.stringify(mergedHome) !== JSON.stringify(s.homeContent)) {
      s.homeContent = mergedHome;
      s.markModified('homeContent');
      dirty = true;
    }
  }

  if (!s.aboutContent || !s.aboutContent.teamImage) {
    s.aboutContent = mergeDefaults(s.aboutContent || {}, defaultAboutContent);
    s.markModified('aboutContent');
    dirty = true;
  } else {
    const mergedAbout = mergeDefaults(s.aboutContent, defaultAboutContent);
    if (JSON.stringify(mergedAbout) !== JSON.stringify(s.aboutContent)) {
      s.aboutContent = mergedAbout;
      s.markModified('aboutContent');
      dirty = true;
    }
  }

  if (!s.favicon) { s.favicon = s.logo || '/images/logo.svg'; dirty = true; }
  if (!s.contentVersion) { s.contentVersion = 1; dirty = true; }

  if (dirty) await s.save();
  return s;
}

export async function bumpContentVersion() {
  try {
    await SiteSettings.findOneAndUpdate(
      { key: 'main' },
      { $inc: { contentVersion: 1 } },
      { upsert: true }
    );
  } catch {
    // non-fatal
  }
}
