import { SiteSettings } from '../models/index.js';
import { defaultHomeContent, defaultAboutContent, defaultPagesContent } from './defaultSiteSections.js';

export function deepMergeDefaults(target = {}, defaults = {}) {
  const out = { ...defaults, ...(target || {}) };
  for (const key of Object.keys(defaults)) {
    const dv = defaults[key];
    const tv = target?.[key];
    if (dv && typeof dv === 'object' && !Array.isArray(dv)) {
      out[key] = deepMergeDefaults(tv && typeof tv === 'object' ? tv : {}, dv);
    } else if (
      tv === undefined ||
      tv === null ||
      (typeof tv === 'string' && tv.trim() === '' && key.toLowerCase().endsWith('image'))
    ) {
      out[key] = dv;
    }
  }
  return out;
}

const DEFAULT_MAP_EMBED = 'https://maps.google.com/maps?q=Pushpa%20Complex%20Sector%2049B%20Chandigarh%20160047&t=&z=15&ie=UTF8&iwloc=&output=embed';

export async function getSettings() {
  let s = await SiteSettings.findOne({ key: 'main' });
  if (!s) {
    s = await SiteSettings.create({
      key: 'main',
      homeContent: defaultHomeContent,
      aboutContent: defaultAboutContent,
      pagesContent: defaultPagesContent,
    });
    return s;
  }

  let dirty = false;
  if (!s.businessName || s.businessName.includes('placeholder') || s.businessName === 'SparkleClean Pro') {
    s.businessName = 'Ritesh Cleaning Service';
    s.tagline = 'Trusted Cleaning Services in Chandigarh, Mohali, Zirakpur, Kharar & Derabassi';
    s.businessDescription = 'Ritesh Cleaning Service provides professional glass cleaning, silicone repair & sealing, mechanized water tank cleaning, home deep cleaning, and commercial office care across Chandigarh Tricity.';
    s.phone = '8264495171';
    s.whatsapp = '+918264495171';
    s.email = 'contact@riteshcleaning.in';
    s.addressLine = 'Pushpa Complex, Sector 49B, House No. 1161, Chandigarh';
    s.serviceLocationsNote = 'Serving Chandigarh, Mohali, Zirakpur, Kharar & Derabassi';
    s.openingHours = 'Mon - Sun: 7:30 AM - 8:00 PM';
    s.mapEmbedUrl = DEFAULT_MAP_EMBED;
    s.logo = '/images/ritesh-logo.png';
    s.logoAlt = 'Ritesh Cleaning Service logo';
    s.favicon = '/favicon.png';
    s.footerDescription = 'Professional residential, commercial, glass cleaning & sealing, and water tank cleaning specialists serving Chandigarh, Mohali, Zirakpur, Kharar & Derabassi.';
    s.footerBadge = 'Verified Local Service · Sector 49B, Chandigarh';
    s.defaultOgImage = '/images/hero-home.jpg';
    s.homeMetaTitle = 'Ritesh Cleaning Service | Best Cleaning Services in Chandigarh Tricity';
    s.homeMetaDescription = 'Trusted cleaning services in Chandigarh, Mohali, Zirakpur, Kharar & Derabassi. Glass cleaning, silicone sealing, water tank, home & office cleaning. Call 8264495171.';
    s.homeContent = defaultHomeContent;
    s.aboutContent = defaultAboutContent;
    s.pagesContent = defaultPagesContent;
    s.markModified('homeContent');
    s.markModified('aboutContent');
    s.markModified('pagesContent');
    dirty = true;
  }

  if (!s.mapEmbedUrl) {
    s.mapEmbedUrl = DEFAULT_MAP_EMBED;
    dirty = true;
  }

  const mergedHome = deepMergeDefaults(s.homeContent || {}, defaultHomeContent);
  if (JSON.stringify(mergedHome) !== JSON.stringify(s.homeContent)) {
    s.homeContent = mergedHome;
    s.markModified('homeContent');
    dirty = true;
  }

  const mergedAbout = deepMergeDefaults(s.aboutContent || {}, defaultAboutContent);
  if (JSON.stringify(mergedAbout) !== JSON.stringify(s.aboutContent)) {
    s.aboutContent = mergedAbout;
    s.markModified('aboutContent');
    dirty = true;
  }

  const mergedPages = deepMergeDefaults(s.pagesContent || {}, defaultPagesContent);
  if (JSON.stringify(mergedPages) !== JSON.stringify(s.pagesContent)) {
    s.pagesContent = mergedPages;
    s.markModified('pagesContent');
    dirty = true;
  }

  if (!s.logo || s.logo === '/images/logo.svg' || s.logo === '/images/ritesh-logo.svg') {
    s.logo = '/images/ritesh-logo.png';
    dirty = true;
  }
  if (!s.favicon || s.favicon === '/images/logo.svg' || s.favicon === '/images/ritesh-logo.svg') {
    s.favicon = '/favicon.png';
    dirty = true;
  }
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
