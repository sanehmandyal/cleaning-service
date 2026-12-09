// Centralized photography manifest & image optimization helpers.
// Every local photograph is sourced from royalty-free Pexels photography (Pexels License),
// inspected for visual accuracy, and bundled in both compressed JPEG and WebP formats.

export const IMAGE_MANIFEST = {
  heroHome: {
    jpg: '/images/hero-home.jpg',
    webp: '/images/hero-home.webp',
    alt: 'Two uniformed cleaning specialists vacuuming and mopping a bright modern living room',
    w: 1920,
    h: 1200,
    source: 'Pexels #6195277 (Pexels License)',
    objectPosition: 'center 25%',
  },
  serviceHome: {
    jpg: '/images/service-home.jpg',
    webp: '/images/service-home.webp',
    alt: 'Housekeeper wiping down a modern residential cabinet surface with a clean microfiber cloth',
    w: 1400,
    h: 875,
    source: 'Pexels #5591651 (Pexels License)',
    objectPosition: 'center 30%',
  },
  serviceDeep: {
    jpg: '/images/service-deep.jpg',
    webp: '/images/service-deep.webp',
    alt: 'Cleaner wearing protective yellow gloves deep-scrubbing a kitchen countertop and stainless steel sink with a sponge',
    w: 1400,
    h: 875,
    source: 'Pexels #5591908 (Pexels License)',
    objectPosition: 'center center',
  },
  serviceMove: {
    jpg: '/images/service-move.jpg',
    webp: '/images/service-move.webp',
    alt: 'Spotless empty apartment room with gleaming polished wood floor and sunlit windows ready for move-in',
    w: 1400,
    h: 875,
    source: 'Pexels #8146330 (Pexels License)',
    objectPosition: 'center center',
  },
  serviceOffice: {
    jpg: '/images/service-office.jpg',
    webp: '/images/service-office.webp',
    alt: 'Commercial cleaning specialist mopping polished hardwood flooring inside a commercial workspace',
    w: 1400,
    h: 875,
    source: 'Pexels #3769711 (Pexels License)',
    objectPosition: 'center 35%',
  },
  serviceCarpet: {
    jpg: '/images/service-carpet.jpg',
    webp: '/images/service-carpet.webp',
    alt: 'Technician using a professional upholstery vacuum nozzle to clean woven sofa and chair fabric',
    w: 1400,
    h: 875,
    source: 'Pexels #4401538 (Pexels License)',
    objectPosition: 'center center',
  },
  serviceWindow: {
    jpg: '/images/service-window.jpg',
    webp: '/images/service-window.webp',
    alt: 'Gloved window cleaner pulling a brass squeegee across a soapy glass window pane',
    w: 1400,
    h: 875,
    source: 'Pexels #31435403 (Pexels License)',
    objectPosition: 'center center',
  },
  transformKitchen: {
    jpg: '/images/transform-kitchen.jpg',
    webp: '/images/transform-kitchen.webp',
    alt: 'Gloved cleaner spraying degreasing solution onto a kitchen gas stovetop with microfiber cloth',
    w: 1400,
    h: 875,
    source: 'Pexels #9462314 (Pexels License)',
  },
  transformBath: {
    jpg: '/images/transform-bath.jpg',
    webp: '/images/transform-bath.webp',
    alt: 'Cleaner in protective gloves scrubbing soap suds across bathroom glass and mirror',
    w: 1400,
    h: 875,
    source: 'Pexels #4239146 (Pexels License)',
  },
  transformLiving: {
    jpg: '/images/transform-living.jpg',
    webp: '/images/transform-living.webp',
    alt: 'Commercial canister HEPA vacuum on a clean area rug over polished hardwood flooring',
    w: 1400,
    h: 875,
    source: 'Pexels #4107276 (Pexels License)',
  },
  transformMoveout: {
    jpg: '/images/transform-moveout.jpg',
    webp: '/images/transform-moveout.webp',
    alt: 'Bright, spotless empty apartment room with gleaming floors and clean glass patio door',
    w: 1400,
    h: 875,
    source: 'Pexels #7031619 (Pexels License)',
  },
  commercialFacility: {
    jpg: '/images/commercial-facility.jpg',
    webp: '/images/commercial-facility.webp',
    alt: 'Spotless modern corporate office corridor with glass partitions and polished flooring',
    w: 1068,
    h: 801,
    source: 'Curated local commercial interior asset',
  },
  cleaningTeam: {
    jpg: '/images/cleaning-team.jpg',
    webp: '/images/cleaning-team.webp',
    alt: 'Three uniformed cleaning technicians holding commercial vacuums and mops inside a bright modern home',
    w: 1395,
    h: 1046,
    source: 'Pexels #6195125 (Pexels License)',
    objectPosition: 'center 20%',
  },
  equipmentHepa: {
    jpg: '/images/equipment-hepa.jpg',
    webp: '/images/equipment-hepa.webp',
    alt: 'Commercial cyclonic HEPA vacuum cleaner alongside uniformed cleaning crew on clean tile floor',
    w: 1000,
    h: 1000,
    source: 'Pexels #6195122 (Pexels License)',
  },
  equipmentSupplies: {
    jpg: '/images/equipment-supplies.jpg',
    webp: '/images/equipment-supplies.webp',
    alt: 'Color-coded red and blue janitorial mop buckets and wall-mounted microfiber cleaning tools',
    w: 1000,
    h: 1000,
    source: 'Pexels #7108400 (Pexels License)',
  },
  blogMoveout: {
    jpg: '/images/blog-moveout.jpg',
    webp: '/images/blog-moveout.webp',
    alt: 'Bright empty apartment living space with clean hardwood floors prepared for landlord inspection',
    w: 1400,
    h: 875,
    source: 'Pexels #8146318 (Pexels License)',
  },
  blogDeepclean: {
    jpg: '/images/blog-deepclean.jpg',
    webp: '/images/blog-deepclean.webp',
    alt: 'Cleaning team unloading a commercial HEPA vacuum cleaner from a service van outside a residence',
    w: 1400,
    h: 875,
    source: 'Pexels #6195895 (Pexels License)',
    objectPosition: 'center 25%',
  },
  blogEcoclean: {
    jpg: '/images/blog-ecoclean.jpg',
    webp: '/images/blog-ecoclean.webp',
    alt: 'Plant-based eco glass cleaning bottle and blue microfiber cloth beside a green houseplant',
    w: 1400,
    h: 875,
    source: 'Pexels #10268087 (Pexels License)',
  },
  blogOffice: {
    jpg: '/images/blog-office.jpg',
    webp: '/images/blog-office.webp',
    alt: 'Organized wooden office desk with multi-purpose surface cleaner bottle and sponge',
    w: 1400,
    h: 875,
    source: 'Pexels #10567360 (Pexels License)',
  },
  areaSouth: {
    jpg: '/images/area-south.jpg',
    webp: '/images/area-south.webp',
    alt: 'Contemporary commercial glass office buildings and landscaped corporate plaza in daylight',
    w: 1200,
    h: 750,
    source: 'Pexels #36675828 (Pexels License)',
  },
};

export const FALLBACK_IMAGE = '/images/hero-home.jpg';

const API_ORIGIN = (() => {
  const env = import.meta.env.VITE_API_URL;
  if (env) return env.replace(/\/api\/?$/, '');
  if (typeof window !== 'undefined') {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return '';
  }
  return 'https://cleaning-service-api-29vb.onrender.com';
})();

/**
 * Resolves stored image URLs across devices:
 * - Absolute https:// (e.g. Cloudinary) URLs get optional auto-format/quality optimization.
 * - Relative /uploads/... URLs resolve to the live backend origin so mobile/other devices load them reliably.
 * - Relative /images/... local static assets stay root-relative.
 */
export function resolveImageUrl(src, { width } = {}) {
  if (!src) return '';
  const trimmed = String(src).trim();
  if (trimmed.startsWith('/uploads/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  if (trimmed.includes('res.cloudinary.com/') && trimmed.includes('/upload/')) {
    const trans = width ? `f_auto,q_auto,w_${width},c_limit` : 'f_auto,q_auto';
    if (!trimmed.includes('/upload/f_auto')) {
      return trimmed.replace('/upload/', `/upload/${trans}/`);
    }
  }
  return trimmed;
}

/**
 * Returns WebP sibling path for local static /images/*.jpg assets.
 */
export function getLocalWebpUrl(src) {
  if (!src) return null;
  const clean = String(src).trim();
  if (clean.startsWith('/images/') && clean.endsWith('.jpg')) {
    return clean.replace(/\.jpg$/i, '.webp');
  }
  return null;
}
