import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import path from 'path';
import { fileURLToPath } from 'url';
import publicRoutes from './routes/public.js';
import adminRoutes, { auth } from './routes/admin.js';
import { seoRouter } from './routes/seo.js';
import { errorHandler } from './middleware/index.js';

for (const k of ['MONGODB_URI', 'JWT_SECRET', 'SITE_URL']) {
  if (!process.env[k]) { console.error(`Missing required env var ${k}`); process.exit(1); }
}
if (process.env.JWT_SECRET.length < 24) { console.error('JWT_SECRET must be at least 24 characters'); process.exit(1); }

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      'script-src': ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com'],
      'connect-src': ["'self'", 'https://www.google-analytics.com', 'https://*.google-analytics.com', 'https://res.cloudinary.com'],
      'frame-src': ['https://www.google.com', 'https://maps.google.com'],
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(compression());

// Build allowed origin set including both www and non-www variants of SITE_URL and CORS_ORIGINS
const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const expandedOrigins = new Set();
for (const raw of [...configuredOrigins, process.env.SITE_URL]) {
  if (!raw) continue;
  try {
    const u = new URL(raw);
    expandedOrigins.add(u.origin);
    if (u.hostname.startsWith('www.')) {
      expandedOrigins.add(`${u.protocol}//${u.hostname.slice(4)}${u.port ? ':' + u.port : ''}`);
    } else if (!u.hostname.includes('localhost') && !u.hostname.includes('127.0.0.1')) {
      expandedOrigins.add(`${u.protocol}//www.${u.hostname}${u.port ? ':' + u.port : ''}`);
    }
  } catch {
    expandedOrigins.add(raw);
  }
}

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (configuredOrigins.length === 0) return true;
  if (expandedOrigins.has(origin)) return true;
  try {
    const u = new URL(origin);
    if (/^[a-z0-9-]+\.vercel\.app$/i.test(u.hostname)) return true;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
  } catch {
    return false;
  }
  return false;
};

app.use(cors({
  origin: (o, cb) => cb(null, isAllowedOrigin(o)),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cache-Control', 'Pragma'],
  exposedHeaders: ['X-Content-Version'],
}));
app.use(express.json({ limit: '2mb' }));
app.use(mongoSanitize());

// HTTPS + www/non-www redirect only for HTML site routes (never redirect /api, /uploads, /healthz, or Render API hosts)
if (process.env.NODE_ENV === 'production') {
  const canon = new URL(process.env.SITE_URL);
  const canonBare = canon.hostname.replace(/^www\./, '');
  app.use((req, res, next) => {
    if (req.path === '/healthz' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    const hostHeader = (req.headers.host || '').split(':')[0].toLowerCase();
    if (hostHeader.endsWith('.onrender.com')) return next();
    if (req.protocol !== 'https' || (hostHeader && (hostHeader === canonBare || hostHeader === `www.${canonBare}`) && hostHeader !== canon.hostname)) {
      return res.redirect(301, `${canon.origin}${req.originalUrl}`);
    }
    next();
  });
}

app.get('/healthz', (_q, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.use('/api/auth', auth);
app.use('/api/admin', adminRoutes);
app.use('/api/public', publicRoutes);
app.use('/api', (_q, res) => res.status(404).json({ error: 'Not found' }));

app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads'), { maxAge: '30d', immutable: true }));

const clientDist = path.resolve(__dirname, '..', process.env.CLIENT_DIST || '../client/dist');
app.use('/assets', express.static(path.join(clientDist, 'assets'), { maxAge: '1y', immutable: true }));
app.use('/images', express.static(path.join(clientDist, 'images'), { maxAge: '7d' }));
app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
app.use(seoRouter(clientDist));
app.use(errorHandler);

await mongoose.connect(process.env.MONGODB_URI);
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server on :${port}`));
