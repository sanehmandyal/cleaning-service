import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { Service, ServiceArea, BlogPost, Redirect } from '../models/index.js';
import { getSettings } from '../utils/settings.js';

const router = Router();
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const siteUrl = () => (process.env.SITE_URL || 'https://cleaning-service-amber-six.vercel.app').replace(/\/$/, '');

const STATIC = {
  '/': { title: null, desc: null, h1: null },
  '/about': { title: 'About Us', desc: 'Learn about Ritesh Cleaning Service in Sector 49B Chandigarh and our glass, tank, home and commercial cleaning standards.', h1: 'About Ritesh Cleaning Service' },
  '/services': { title: 'Cleaning Services in Chandigarh Tricity', desc: 'Glass cleaning, silicone repair & sealing, water tank cleaning, home deep cleaning & commercial cleaning in Chandigarh.', h1: 'Our Cleaning Services' },
  '/locations': { title: 'Chandigarh Tricity Service Locations', desc: 'Cleaning services across Chandigarh, Mohali, Zirakpur, Kharar, and Derabassi.', h1: 'Locations We Serve' },
  '/gallery': { title: 'Project Gallery', desc: 'Photos from our Chandigarh Tricity cleaning, glass sealing and deep clean projects.', h1: 'Project Gallery' },
  '/reviews': { title: 'Customer Reviews', desc: 'Verified client experiences with Ritesh Cleaning Service across Tricity.', h1: 'Customer Reviews' },
  '/faqs': { title: 'Frequently Asked Questions', desc: 'Answers to common questions about glass cleaning, water tank sanitization, silicone sealing & booking in Chandigarh.', h1: 'Frequently Asked Questions' },
  '/contact': { title: 'Contact Us', desc: 'Call 8264495171, WhatsApp or visit Pushpa Complex, Sector 49B, House No. 1161, Chandigarh.', h1: 'Contact Ritesh Cleaning Service' },
  '/book-cleaning': { title: 'Book a Cleaning Service', desc: 'Schedule glass cleaning, water tank sanitization, or home/office cleaning online across Chandigarh Tricity.', h1: 'Book a Cleaning Service' },
  '/get-a-quote': { title: 'Get a Free Quote', desc: 'Request an upfront quote from Ritesh Cleaning Service in Chandigarh, Mohali, Zirakpur, Kharar, or Derabassi.', h1: 'Get a Free Cleaning Quote' },
  '/blog': { title: 'Cleaning Guides & Tips', desc: 'Practical glass cleaning, water tank hygiene, silicone sealing and commercial cleaning guides for Chandigarh.', h1: 'Cleaning Guides & Tips' },
  '/pricing': { title: 'Packages & Transparent Quotes', desc: 'Explore transparent service packages for glass cleaning, water tank cleaning and deep home care in Chandigarh.', h1: 'Packages & Quotations' },
  '/why-choose-us': { title: 'Why Choose Ritesh Cleaning Service', desc: 'Local accountability from Sector 49B Chandigarh, specialized equipment, and upfront clear quotations.', h1: 'Why Choose Us' },
  '/privacy-policy': { title: 'Privacy Policy', desc: 'How Ritesh Cleaning Service handles your booking and enquiry details.', h1: 'Privacy Policy' },
  '/terms-and-conditions': { title: 'Terms and Conditions', desc: 'Service terms and policies for Ritesh Cleaning Service bookings.', h1: 'Terms and Conditions' },
};
const NOINDEX_PREFIX = ['/admin'];

function buildLocalBusinessSchema(s, base) {
  const lb = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${base}/#localbusiness`,
    name: s.businessName || 'Ritesh Cleaning Service',
    description: s.businessDescription || s.tagline,
    url: `${base}/`,
    telephone: s.phone || '8264495171',
    areaServed: ['Chandigarh', 'Mohali', 'Zirakpur', 'Kharar', 'Derabassi'].map((city) => ({ '@type': 'City', name: city })),
    hasMap: 'https://www.google.com/maps/search/?api=1&query=Pushpa+Complex+Sector+49B+House+1161+Chandigarh',
  };
  if (s.email) lb.email = s.email;
  if (s.logo) lb.logo = s.logo.startsWith('http') ? s.logo : `${base}${s.logo}`;
  if (s.defaultOgImage) lb.image = s.defaultOgImage.startsWith('http') ? s.defaultOgImage : `${base}${s.defaultOgImage}`;
  if (s.addressLine) {
    lb.address = {
      '@type': 'PostalAddress',
      streetAddress: s.addressLine,
      addressLocality: 'Chandigarh',
      addressRegion: 'CH',
      postalCode: '160047',
      addressCountry: 'IN',
    };
  }
  const sameAs = Object.values(s.social?.toObject?.() || s.social || {}).filter(Boolean);
  if (sameAs.length) lb.sameAs = sameAs;
  return lb;
}

async function resolvePage(p, s) {
  const base = siteUrl();
  const brand = s.businessName || 'Ritesh Cleaning Service';
  const crumbs = [{ name: 'Home', url: base + '/' }];
  let page = null;
  const jsonld = [];
  let body = '';
  const m = p.match(/^\/(services|locations|service-areas|blog)\/([a-z0-9-]+)$/);

  if (m) {
    const [, rawKind, slug] = m;
    const kind = rawKind === 'service-areas' ? 'locations' : rawKind;
    const Model = kind === 'services' ? Service : kind === 'locations' ? ServiceArea : BlogPost;
    const d = await Model.findOne({ slug, status: 'published', ...(kind === 'blog' ? { publishedAt: { $lte: new Date() } } : {}) }).lean();
    if (!d) return { status: 404, title: 'Page not found', desc: '', noindex: true, body: '<h1>Page not found</h1>', jsonld: [], canonical: null };
    const name = d.name || d.title;
    crumbs.push(
      { name: kind === 'services' ? 'Services' : kind === 'blog' ? 'Blog' : 'Locations', url: `${base}/${kind}` },
      { name, url: `${base}/${kind}/${slug}` }
    );
    page = {
      title: d.metaTitle || `${name} | ${brand}`,
      desc: d.metaDescription || d.summary || d.excerpt || d.intro || '',
      ogTitle: d.ogTitle || d.metaTitle || `${name} | ${brand}`,
      ogDescription: d.ogDescription || d.metaDescription || d.summary || d.excerpt || d.intro || '',
      ogImage: d.ogImage || d.heroImage,
      canonical: d.canonicalUrl || `${base}/${kind}/${slug}`,
      noindex: d.noindex,
      img: d.ogImage || d.heroImage,
      ogType: kind === 'blog' ? 'article' : 'website',
    };
    body = `<h1>${esc(name)}</h1><p>${esc(d.summary || d.excerpt || d.intro || '')}</p>` +
      String(d.content || d.localContent || '').split(/\n{2,}/).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('') +
      ((d.inclusions || []).length ? `<h2>What is included</h2><ul>${d.inclusions.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '') +
      ((d.faqs || []).length ? `<h2>FAQs</h2>${d.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}` : '');

    if (kind === 'services' || kind === 'locations') {
      jsonld.push({
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: kind === 'locations' ? `Cleaning Services in ${name}` : name,
        description: page.desc,
        areaServed: kind === 'locations' ? { '@type': 'City', name } : ['Chandigarh', 'Mohali', 'Zirakpur', 'Kharar', 'Derabassi'].map((c) => ({ '@type': 'City', name: c })),
        provider: { '@id': `${base}/#localbusiness` },
        url: page.canonical,
      });
      if (kind === 'services' && Array.isArray(d.process) && d.process.length > 0) {
        jsonld.push({
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: `How ${name} is performed`,
          step: d.process.map((stepText, idx) => ({ '@type': 'HowToStep', position: idx + 1, name: stepText })),
        });
      }
      if (Array.isArray(d.faqs) && d.faqs.length > 0) {
        jsonld.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: d.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        });
      }
    }
    if (kind === 'blog') {
      jsonld.push({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: d.title,
        description: page.desc,
        image: page.img ? (page.img.startsWith('http') ? page.img : `${base}${page.img}`) : undefined,
        datePublished: d.publishedAt,
        dateModified: d.updatedAt,
        author: { '@type': 'Organization', name: d.author || brand },
        publisher: {
          '@type': 'Organization',
          '@id': `${base}/#localbusiness`,
          name: brand,
          logo: { '@type': 'ImageObject', url: `${base}/images/ritesh-logo.png` },
        },
        mainEntityOfPage: page.canonical,
      });
    }
  } else if (p === '/') {
    page = {
      title: s.homeMetaTitle || `${brand} | ${s.tagline}`,
      desc: s.homeMetaDescription || s.tagline,
      canonical: base + '/',
    };
    body = `<h1>${esc(brand)}</h1><p>${esc(s.tagline)}</p>`;
    const [svcs, areas] = await Promise.all([
      Service.find({ status: 'published' }).sort({ sortOrder: 1 }).lean(),
      ServiceArea.find({ status: 'published' }).sort({ sortOrder: 1 }).lean(),
    ]);
    body += `<h2>Services</h2><ul>${svcs.map((x) => `<li><a href="/services/${x.slug}">${esc(x.name)}</a></li>`).join('')}</ul>`;
    body += `<h2>Tricity Locations</h2><ul>${areas.map((x) => `<li><a href="/locations/${x.slug}">${esc(x.name)}</a></li>`).join('')}</ul>`;
    jsonld.push({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${base}/#website`, name: brand, url: base + '/' });
  } else if (STATIC[p]) {
    const st = STATIC[p];
    page = { title: `${st.title} | ${brand}`, desc: st.desc, canonical: base + p };
    body = `<h1>${esc(st.h1)}</h1><p>${esc(st.desc)}</p>`;
    if (p === '/services') {
      const l = await Service.find({ status: 'published' }).sort({ sortOrder: 1 }).lean();
      body += `<ul>${l.map((x) => `<li><a href="/services/${x.slug}">${esc(x.name)}</a></li>`).join('')}</ul>`;
    }
    if (p === '/locations') {
      const l = await ServiceArea.find({ status: 'published' }).sort({ sortOrder: 1 }).lean();
      body += `<ul>${l.map((x) => `<li><a href="/locations/${x.slug}">${esc(x.name)}</a></li>`).join('')}</ul>`;
    }
    if (p === '/blog') {
      const l = await BlogPost.find({ status: 'published', publishedAt: { $lte: new Date() } }).lean();
      body += `<ul>${l.map((x) => `<li><a href="/blog/${x.slug}">${esc(x.title)}</a></li>`).join('')}</ul>`;
    }
    if (p === '/faqs') {
      const genFaqs = s.pagesContent?.faqsPage?.generalFaqs || [];
      if (genFaqs.length > 0) {
        body += genFaqs.map((f) => `<h2>${esc(f.q)}</h2><p>${esc(f.a)}</p>`).join('');
        jsonld.push({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: genFaqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        });
      }
    }
    crumbs.push({ name: st.title, url: base + p });
  } else {
    return { status: 404, title: 'Page not found', desc: '', noindex: true, body: '<h1>Page not found</h1>', jsonld: [], canonical: null };
  }

  if (crumbs.length > 1) {
    jsonld.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
    });
  }
  jsonld.push(buildLocalBusinessSchema(s, base));

  return { status: 200, ...page, body, jsonld };
}

export async function renderHtml(req, template) {
  const p = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
  const s = await getSettings();
  if (NOINDEX_PREFIX.some((x) => p.startsWith(x))) {
    return { status: 200, html: template.replace('<!--SEO_HEAD-->', '<title>Admin | Ritesh Cleaning Service</title><meta name="robots" content="noindex,nofollow">').replace('<!--SEO_BODY-->', '') };
  }
  const r = await resolvePage(p, s);
  const base = siteUrl();
  const noindex = r.noindex || r.status === 404;
  const ogImg = r.ogImage || r.img || s.defaultOgImage || s.homeContent?.heroImage;
  const absOgImg = ogImg ? (ogImg.startsWith('http') ? ogImg : base + ogImg) : '';
  const fav = (!s.favicon || s.favicon === '/images/logo.svg' || s.favicon === '/images/ritesh-logo.svg') ? '/favicon.png' : s.favicon;
  const head = [
    `<title>${esc(r.title)}</title>`,
    fav && `<link rel="icon" href="${esc(fav.startsWith('http') ? fav : base + fav)}">`,
    r.desc && `<meta name="description" content="${esc(r.desc)}">`,
    r.canonical && !noindex && `<link rel="canonical" href="${esc(r.canonical)}">`,
    noindex ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">',
    `<meta property="og:site_name" content="${esc(s.businessName || 'Ritesh Cleaning Service')}">`,
    `<meta property="og:title" content="${esc(r.ogTitle || r.title)}">`,
    (r.ogDescription || r.desc) && `<meta property="og:description" content="${esc(r.ogDescription || r.desc)}">`,
    `<meta property="og:type" content="${esc(r.ogType || 'website')}">`,
    r.canonical && `<meta property="og:url" content="${esc(r.canonical)}">`,
    absOgImg && `<meta property="og:image" content="${esc(absOgImg)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(r.ogTitle || r.title)}">`,
    (r.ogDescription || r.desc) && `<meta name="twitter:description" content="${esc(r.ogDescription || r.desc)}">`,
    absOgImg && `<meta name="twitter:image" content="${esc(absOgImg)}">`,
    s.analytics?.gscVerification && `<meta name="google-site-verification" content="${esc(s.analytics.gscVerification)}">`,
    ...r.jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
    s.analytics?.ga4Id && /^G-[A-Z0-9]+$/.test(s.analytics.ga4Id) && `<script async src="https://www.googletagmanager.com/gtag/js?id=${s.analytics.ga4Id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${s.analytics.ga4Id}');</script>`,
  ].filter(Boolean).join('\n');
  const html = template.replace('<!--SEO_HEAD-->', head).replace('<!--SEO_BODY-->', r.body);
  return { status: r.status, html };
}

export function seoRouter(clientDist) {
  const indexPath = path.join(clientDist, 'index.html');

  router.get('/robots.txt', (_q, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${siteUrl()}/sitemap.xml\n`);
  });

  const renderLlms = async (_q, res, next) => {
    try {
      const base = siteUrl();
      const [s, svcs, areas, posts] = await Promise.all([
        getSettings(),
        Service.find({ status: 'published', noindex: { $ne: true } }).sort({ sortOrder: 1 }).lean(),
        ServiceArea.find({ status: 'published', noindex: { $ne: true } }).sort({ sortOrder: 1 }).lean(),
        BlogPost.find({ status: 'published', noindex: { $ne: true } }).sort({ publishedAt: -1 }).lean(),
      ]);
      const faqs = s.pagesContent?.faqsPage?.generalFaqs || [];
      const md = [
        `# ${s.businessName || 'Ritesh Cleaning Service'}`,
        '',
        `> ${s.businessDescription || s.tagline}`,
        '',
        '## Business Details',
        `- **Official Website**: ${base}/`,
        `- **Location**: ${s.addressLine}`,
        `- **Phone / WhatsApp**: ${s.phone}`,
        `- **Email**: ${s.email}`,
        `- **Hours**: ${s.openingHours}`,
        '',
        '## Cleaning Services',
        ...svcs.map((x) => `- [${x.name}](${base}/services/${x.slug}): ${x.summary || ''}`),
        '',
        '## Service Locations',
        ...areas.map((x) => `- [Cleaning Services in ${x.name}](${base}/locations/${x.slug}): ${x.intro || ''}`),
        '',
        '## Cleaning Guides',
        ...posts.map((x) => `- [${x.title}](${base}/blog/${x.slug}): ${x.excerpt || ''}`),
        '',
        '## Key Pages',
        `- [Home](${base}/)`,
        `- [About Us](${base}/about)`,
        `- [All Services](${base}/services)`,
        `- [Locations](${base}/locations)`,
        `- [FAQs](${base}/faqs)`,
        `- [Contact Us](${base}/contact)`,
        '',
        '## Frequently Asked Questions',
        ...faqs.map((f) => `- **${f.q}** ${f.a}`),
        '',
      ].join('\n');
      res.set('Cache-Control', 'no-cache').type('text/markdown; charset=utf-8').send(md);
    } catch (e) { next(e); }
  };

  router.get('/llms.txt', renderLlms);
  router.get('/llm.txt', renderLlms);

  router.get('/sitemap.xml', async (_q, res, next) => {
    try {
      const base = siteUrl();
      const [svc, area, blog] = await Promise.all([
        Service.find({ status: 'published', noindex: { $ne: true } }).select('slug updatedAt canonicalUrl').lean(),
        ServiceArea.find({ status: 'published', noindex: { $ne: true } }).select('slug updatedAt canonicalUrl').lean(),
        BlogPost.find({ status: 'published', noindex: { $ne: true }, publishedAt: { $lte: new Date() } }).select('slug updatedAt canonicalUrl').lean(),
      ]);
      const self = (d, url) => !d.canonicalUrl || d.canonicalUrl === url;
      const urls = [
        ...Object.keys(STATIC).filter((x) => !['/privacy-policy', '/terms-and-conditions'].includes(x)).map((x) => ({ loc: base + (x === '/' ? '/' : x) })),
        ...svc.map((d) => ({ loc: `${base}/services/${d.slug}`, d })),
        ...area.map((d) => ({ loc: `${base}/locations/${d.slug}`, d })),
        ...blog.map((d) => ({ loc: `${base}/blog/${d.slug}`, d })),
      ].filter((u) => !u.d || self(u.d, u.loc));
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `<url><loc>${esc(u.loc)}</loc>${u.d ? `<lastmod>${new Date(u.d.updatedAt).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('\n') + '\n</urlset>';
      res.set('Cache-Control', 'no-cache').type('application/xml').send(xml);
    } catch (e) { next(e); }
  });

  // 301 Redirects from legacy paths & DB redirects
  router.get('/service-areas', (_q, res) => res.redirect(301, '/locations'));
  router.get('/service-areas/:slug', (q, res) => res.redirect(301, `/locations/${q.params.slug}`));

  router.use(async (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/assets')) return next();
    try {
      const r = await Redirect.findOne({ from: req.path }).lean();
      if (r) return res.redirect(r.code || 301, r.to);
    } catch { /* ignore */ }
    next();
  });

  router.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api') || path.extname(req.path)) return next();
    if (!fs.existsSync(indexPath)) return res.status(503).send('Client not built. Run: npm run build in /client');
    try {
      const { status, html } = await renderHtml(req, fs.readFileSync(indexPath, 'utf8'));
      res.status(status).set('Cache-Control', 'no-cache').type('html').send(html);
    } catch (e) { next(e); }
  });
  return router;
}
