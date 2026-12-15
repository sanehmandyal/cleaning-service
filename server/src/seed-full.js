import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Service, ServiceArea, BlogPost, SiteSettings, GalleryItem } from './models/index.js';
import { servicesData, areasData, blogData } from './utils/initialData.js';
import { defaultHomeContent, defaultAboutContent, defaultPagesContent } from './utils/defaultSiteSections.js';

await mongoose.connect(process.env.MONGODB_URI);
console.log('Updating database with full site content and admin credentials...');

// 0. Seed Admin user
const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@example.com').toLowerCase();
const adminPass = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe!12345';
await User.updateOne(
  { email: adminEmail },
  {
    $set: {
      email: adminEmail,
      name: 'Admin',
      role: 'admin',
      passwordHash: await bcrypt.hash(adminPass, 12),
    },
  },
  { upsert: true }
);
console.log(`Admin user ensured: ${adminEmail}`);

// 1. Site Settings + Homepage / About CMS sections
await SiteSettings.updateOne(
  { key: 'main' },
  {
    $set: {
      businessName: 'SparkleClean Pro',
      tagline: 'Premium Residential & Commercial Cleaning Services',
      businessDescription: 'Top-rated, bonded & insured cleaning specialists delivering spotless residential, deep cleaning, move-in/out, and commercial office care.',
      phone: '+1 (800) 555-0199',
      whatsapp: '+18005550199',
      email: 'contact@sparklecleanpro.com',
      addressLine: 'Greater Metropolitan Area & Surrounding Suburbs',
      serviceLocationsNote: 'Serving Downtown Metro, Westside Suburbs, North Tech Corridor & South Bay',
      openingHours: 'Mon - Sat: 7:30 AM - 7:00 PM | Sun: 9:00 AM - 4:00 PM',
      logo: '/images/logo.svg',
      logoAlt: 'SparkleClean Pro logo',
      favicon: '/images/logo.svg',
      defaultOgImage: '/images/hero-home.jpg',
      homeMetaTitle: 'SparkleClean Pro | Trusted Home & Commercial Cleaning Services',
      homeMetaDescription: 'Top-rated, bonded & insured cleaning professionals. Residential, deep cleaning, move-in/out, and commercial cleaning with our 100% satisfaction guarantee.',
      social: {
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com',
        linkedin: 'https://linkedin.com',
        googleBusiness: 'https://maps.google.com',
      },
      homeContent: defaultHomeContent,
      aboutContent: defaultAboutContent,
      pagesContent: defaultPagesContent,
    },
    $inc: { contentVersion: 1 },
  },
  { upsert: true }
);

// 2. Services
for (const svc of servicesData) {
  await Service.updateOne({ slug: svc.slug }, { $set: svc }, { upsert: true });
}
console.log('Services updated with verified cleaning photography!');

// 3. Service Areas
for (const a of areasData) {
  await ServiceArea.updateOne({ slug: a.slug }, { $set: a }, { upsert: true });
}
console.log('Service areas updated with verified landscape photography!');

// 4. Gallery Items
const galleryData = [
  {
    image: '/images/gallery-kitchen-1.jpg',
    alt: 'Commercial stainless steel kitchen sink deep cleaning and sanitization under running water',
    caption: 'Deep kitchen sink sanitization and stainless steel polishing',
    serviceSlug: 'deep-cleaning',
    areaSlug: 'downtown-metro',
    status: 'published',
  },
  {
    image: '/images/gallery-bath-1.jpg',
    alt: 'Gloved hand scrubbing porcelain bathroom basin and brass faucet with foaming cleaner',
    caption: 'Limescale descaling and bathroom vanity polishing',
    serviceSlug: 'deep-cleaning',
    areaSlug: 'westside-suburbs',
    status: 'published',
  },
  {
    image: '/images/gallery-living-1.jpg',
    alt: 'Bright residential living room with polished hardwood floor, fireplace, and spotless sofa',
    caption: 'Bi-weekly residential maintenance and hardwood floor care',
    serviceSlug: 'home-cleaning',
    areaSlug: 'westside-suburbs',
    status: 'published',
  },
  {
    image: '/images/gallery-office-1.jpg',
    alt: 'Technician in protective gear and blue glove sanitizing an office surface with a microfiber cloth',
    caption: 'Evening commercial desk disinfection and facility sanitization',
    serviceSlug: 'office-cleaning',
    areaSlug: 'north-tech-district',
    status: 'published',
  },
  {
    image: '/images/gallery-window-1.jpg',
    alt: 'Commercial window cleaner in safety harness squeegeeing a high-rise glass facade',
    caption: 'Streak-free exterior and commercial facade glass treatment',
    serviceSlug: 'window-glass-cleaning',
    areaSlug: 'downtown-metro',
    status: 'published',
  },
  {
    image: '/images/gallery-carpet-1.jpg',
    alt: 'Specialist in protective gear operating a high-temperature steam wand over residential carpet',
    caption: 'High-temperature steam extraction and carpet sanitization',
    serviceSlug: 'carpet-upholstery-cleaning',
    areaSlug: 'south-bay-district',
    status: 'published',
  },
  {
    image: '/images/gallery-bath-2.jpg',
    alt: 'Cleaner in protective yellow rubber gloves sanitizing bathroom porcelain fixture with sponge',
    caption: 'Complete bathroom fixture disinfection and grout care',
    serviceSlug: 'deep-cleaning',
    areaSlug: 'westside-suburbs',
    status: 'published',
  },
  {
    image: '/images/gallery-kitchen-2.jpg',
    alt: 'Hand scrubbing stainless kitchen sink basin and chrome faucet with green scouring sponge',
    caption: 'Kitchen sink degreasing and quartz counter detail',
    serviceSlug: 'home-cleaning',
    areaSlug: 'westside-suburbs',
    status: 'published',
  },
  {
    image: '/images/gallery-bedroom-1.jpg',
    alt: 'Sunlit open-concept residential living and dining suite with spotless carpet and clear windows',
    caption: 'Full-home refresh with HEPA vacuuming and surface dusting',
    serviceSlug: 'home-cleaning',
    areaSlug: 'westside-suburbs',
    status: 'published',
  },
];

await GalleryItem.deleteMany({});
await GalleryItem.insertMany(galleryData);
console.log('Gallery items updated with verified cleaning photography!');

// 5. Blog Posts
for (const b of blogData) {
  await BlogPost.updateOne({ slug: b.slug }, { $set: b }, { upsert: true });
}
console.log('Blog posts updated with verified photography!');

await mongoose.disconnect();
console.log('Database sync completed!');
