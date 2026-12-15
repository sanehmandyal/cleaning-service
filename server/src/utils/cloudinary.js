import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

function parseCloudinaryConfig() {
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    return {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME.trim(),
      apiKey: process.env.CLOUDINARY_API_KEY.trim(),
      apiSecret: process.env.CLOUDINARY_API_SECRET.trim(),
    };
  }
  const raw = process.env.CLOUDINARY_URL;
  if (raw && raw.startsWith('cloudinary://')) {
    try {
      const u = new URL(raw);
      if (u.hostname && u.username && u.password) {
        return {
          cloudName: u.hostname,
          apiKey: decodeURIComponent(u.username),
          apiSecret: decodeURIComponent(u.password),
        };
      }
    } catch {
      // ignore malformed URL
    }
  }
  return null;
}

export function isCloudinaryConfigured() {
  return Boolean(parseCloudinaryConfig());
}

function signParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${toSign}${apiSecret}`).digest('hex');
}

export async function uploadToCloudinary(buffer, mimetype, originalname = 'image.jpg', folder = 'ritesh-cleaning') {
  const cfg = parseCloudinaryConfig();
  if (!cfg) throw new Error('Cloudinary is not configured');

  const timestamp = Math.floor(Date.now() / 1000);
  const signable = { folder, timestamp };
  const signature = signParams(signable, cfg.apiSecret);

  const form = new FormData();
  const blob = new Blob([buffer], { type: mimetype || 'image/jpeg' });
  form.append('file', blob, originalname);
  form.append('api_key', cfg.apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`, {
    method: 'POST',
    body: form,
  });

  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
    format: data.format,
    bytes: data.bytes,
    provider: 'cloudinary',
  };
}

export async function deleteFromCloudinary(publicId) {
  const cfg = parseCloudinaryConfig();
  if (!cfg || !publicId) return { ok: false, skipped: true };

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ public_id: publicId, timestamp }, cfg.apiSecret);

  const form = new FormData();
  form.append('public_id', publicId);
  form.append('api_key', cfg.apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/destroy`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  return { ok: res.ok && (data.result === 'ok' || data.result === 'not found'), result: data.result };
}

export function saveToLocalDisk(buffer, ext, uploadDir) {
  fs.mkdirSync(uploadDir, { recursive: true });
  const filename = `${crypto.randomBytes(10).toString('hex')}${ext}`;
  const fullPath = path.join(uploadDir, filename);
  fs.writeFileSync(fullPath, buffer);
  return {
    filename,
    url: `/uploads/${filename}`,
    provider: 'local',
    bytes: buffer.length,
  };
}

export function removeLocalFile(filename, uploadDir) {
  if (!filename) return false;
  const safeName = path.basename(filename);
  const fullPath = path.join(uploadDir, safeName);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
    return true;
  }
  return false;
}
