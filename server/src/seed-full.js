import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Service, ServiceArea, BlogPost, SiteSettings, GalleryItem, Redirect } from './models/index.js';
import { servicesData, areasData, blogData } from './utils/initialData.js';
import { defaultHomeContent, defaultAboutContent, defaultPagesContent } from './utils/defaultSiteSections.js';

await mongoose.connect(process.env.MONGODB_URI);
console.log('Syncing Ritesh Cleaning Service database...');

// 0. Replace legacy admin credential with updated admin credential
const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@riteshcleaning.in').toLowerCase().trim();
const adminPass = process.env.SEED_ADMIN_PASSWORD || 'Ritesh@49B1161';
if (adminEmail !== 'admin@example.com') {
  await User.deleteMany({ email: 'admin@example.com' });
}
await User.updateOne(
  { email: adminEmail },
  {
    $set: {
      email: adminEmail,
      name: 'Ritesh Admin',
      role: 'admin',
      passwordHash: await bcrypt.hash(adminPass, 12),
    },
  },
  { upsert: true }
);
console.log(`Admin user updated: ${adminEmail}`);

// 1. Site Settings + Homepage / About / Pages CMS sections
await SiteSettings.updateOne(
  { key: 'main' },
  {
    $set: {
      businessName: 'Ritesh Cleaning Service',
      tagline: 'Trusted Cleaning Services in Chandigarh, Mohali, Zirakpur, Kharar & Derabassi',
      businessDescription: 'Ritesh Cleaning Service provides professional glass cleaning, silicone repair & sealing, mechanized water tank cleaning, home deep cleaning, and commercial office care across Chandigarh Tricity from Pushpa Complex, Sector 49B, House No. 1161.',
      phone: '8264495171',
      whatsapp: '+918264495171',
      email: 'contact@riteshcleaning.in',
      addressLine: 'Pushpa Complex, Sector 49B, House No. 1161, Chandigarh',
      serviceLocationsNote: 'Serving Chandigarh, Mohali, Zirakpur, Kharar & Derabassi',
      openingHours: 'Mon - Sun: 7:30 AM - 8:00 PM',
      mapEmbedUrl: 'https://maps.google.com/maps?q=Pushpa%20Complex%20Sector%2049B%20Chandigarh%20160047&t=&z=15&ie=UTF8&iwloc=&output=embed',
      logo: '/images/ritesh-logo.svg',
      logoAlt: 'Ritesh Cleaning Service logo',
      favicon: '/images/ritesh-logo.svg',
      footerDescription: 'Professional residential, commercial, glass cleaning & sealing, and water tank cleaning specialists serving Chandigarh, Mohali, Zirakpur, Kharar & Derabassi.',
      footerBadge: 'Verified Local Service · Sector 49B, Chandigarh',
      defaultOgImage: '/images/hero-home.jpg',
      homeMetaTitle: 'Ritesh Cleaning Service | Best Cleaning Services in Chandigarh Tricity',
      homeMetaDescription: 'Trusted cleaning services in Chandigarh, Mohali, Zirakpur, Kharar & Derabassi. Glass cleaning, silicone sealing, water tank, home & office cleaning. Call 8264495171.',
      homeContent: defaultHomeContent,
      aboutContent: defaultAboutContent,
      pagesContent: defaultPagesContent,
    },
    $inc: { contentVersion: 1 },
  },
  { upsert: true }
);

// 2. Services (replace old demo slugs cleanly)
await Service.deleteMany({ slug: { $nin: servicesData.map((s) => s.slug) } });
for (const svc of servicesData) {
  await Service.updateOne({ slug: svc.slug }, { $set: svc }, { upsert: true });
}
console.log('Tricity cleaning services updated!');

// 3. Locations (Chandigarh, Mohali, Zirakpur, Kharar, Derabassi)
await ServiceArea.deleteMany({ slug: { $nin: areasData.map((a) => a.slug) } });
for (const a of areasData) {
  await ServiceArea.updateOne({ slug: a.slug }, { $set: a }, { upsert: true });
}
console.log('Tricity location pages updated!');

// 4. Gallery Items
const galleryData = [
  {
    image: '/images/service-window.jpg',
    alt: 'Commercial and showroom window glass cleaning in Chandigarh with brass squeegee',
    caption: 'Streak-free facade and showroom glass cleaning across Chandigarh & Zirakpur',
    serviceSlug: 'glass-cleaning-services',
    areaSlug: 'chandigarh',
    status: 'published',
  },
  {
    image: '/images/gallery-window-1.jpg',
    alt: 'Technician performing exterior glass facade maintenance and waterproof sealing',
    caption: 'Exterior glass cleaning and weatherproof silicone joint sealing',
    serviceSlug: 'glass-repair-sealing',
    areaSlug: 'zirakpur',
    status: 'published',
  },
  {
    image: '/images/gallery-bath-1.jpg',
    alt: 'Sanitizing domestic water fixtures and overhead tank inlets with safe cleaners',
    caption: 'Water tank sanitization and bathroom hard-water descaling in Mohali',
    serviceSlug: 'water-tank-cleaning',
    areaSlug: 'mohali',
    status: 'published',
  },
  {
    image: '/images/gallery-kitchen-1.jpg',
    alt: 'Stainless steel kitchen sink degreasing and sanitization in Sector 49 Chandigarh',
    caption: 'Kitchen chimney and stainless sink deep degreasing',
    serviceSlug: 'deep-cleaning',
    areaSlug: 'chandigarh',
    status: 'published',
  },
  {
    image: '/images/gallery-living-1.jpg',
    alt: 'Clean residential living room with polished floors and fresh upholstery',
    caption: 'Full residential house cleaning in Sunny Enclave, Kharar',
    serviceSlug: 'residential-cleaning',
    areaSlug: 'kharar',
    status: 'published',
  },
  {
    image: '/images/gallery-office-1.jpg',
    alt: 'Commercial office desk sanitization and workstation disinfecting',
    caption: 'Commercial office cleaning in Mohali IT City and Derabassi',
    serviceSlug: 'commercial-office-cleaning',
    areaSlug: 'mohali',
    status: 'published',
  },
  {
    image: '/images/gallery-carpet-1.jpg',
    alt: 'Commercial steam extraction wand deep-cleaning carpet and sofa fabric',
    caption: 'Sofa, carpet and mattress deep extraction cleaning',
    serviceSlug: 'sofa-carpet-cleaning',
    areaSlug: 'chandigarh',
    status: 'published',
  },
  {
    image: '/images/gallery-kitchen-2.jpg',
    alt: 'Scrubbing stainless kitchen sink and faucet fixtures cleanly',
    caption: 'Non-corrosive stone countertop and sink detailing',
    serviceSlug: 'deep-cleaning',
    areaSlug: 'zirakpur',
    status: 'published',
  },
  {
    image: '/images/gallery-bedroom-1.jpg',
    alt: 'Bright move-in ready residential room with spotless glass windows',
    caption: 'Post-renovation flat reset and window track cleanup in Derabassi',
    serviceSlug: 'residential-cleaning',
    areaSlug: 'derabassi',
    status: 'published',
  },
];

await GalleryItem.deleteMany({});
await GalleryItem.insertMany(galleryData);
console.log('Gallery items updated!');

// 5. Blog Posts
await BlogPost.deleteMany({ slug: { $nin: blogData.map((b) => b.slug) } });
for (const b of blogData) {
  await BlogPost.updateOne({ slug: b.slug }, { $set: b }, { upsert: true });
}
console.log('Chandigarh SEO blog articles updated!');

// 6. Preserve link equity with 301 Redirects from legacy slugs
const redirects = [
  { from: '/service-areas', to: '/locations', code: 301 },
  { from: '/service-areas/downtown-metro', to: '/locations/chandigarh', code: 301 },
  { from: '/service-areas/westside-suburbs', to: '/locations/kharar', code: 301 },
  { from: '/service-areas/north-tech-district', to: '/locations/mohali', code: 301 },
  { from: '/service-areas/south-bay-district', to: '/locations/zirakpur', code: 301 },
  { from: '/services/home-cleaning', to: '/services/residential-cleaning', code: 301 },
  { from: '/services/office-cleaning', to: '/services/commercial-office-cleaning', code: 301 },
  { from: '/services/window-glass-cleaning', to: '/services/glass-cleaning-services', code: 301 },
  { from: '/services/carpet-upholstery-cleaning', to: '/services/sofa-carpet-cleaning', code: 301 },
  { from: '/services/move-in-out-cleaning', to: '/services/deep-cleaning', code: 301 },
];
for (const r of redirects) {
  await Redirect.updateOne({ from: r.from }, { $set: r }, { upsert: true });
}
console.log('301 Redirects configured cleanly!');

await mongoose.disconnect();
console.log('Database sync completed!');
