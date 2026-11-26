import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist', 'chat-frontend', 'browser');
const PORT = Number(process.env.PORT || 4200);
const HOST = process.env.HOST || '0.0.0.0';
const BACKEND_HOST = process.env.BACKEND_HOST || '127.0.0.1';
const BACKEND_PORT = Number(process.env.BACKEND_PORT || 8088);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg']);
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
};

// In-memory compressed asset cache for immutable hashed bundles
const assetCache = new Map();

function getCachedOrReadAsset(filePath, isImmutable) {
  if (isImmutable && assetCache.has(filePath)) {
    return assetCache.get(filePath);
  }
  const raw = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const shouldCompress = COMPRESSIBLE_EXTS.has(ext) && raw.length >= 512;
  const entry = {
    raw,
    br: shouldCompress
      ? zlib.brotliCompressSync(raw, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: isImmutable ? 11 : 5 }
        })
      : null,
    gzip: shouldCompress ? zlib.gzipSync(raw, { level: isImmutable ? 9 : 6 }) : null
  };
  if (isImmutable && assetCache.size < 256) {
    assetCache.set(filePath, entry);
  }
  return entry;
}

const HASHED_ASSET_RE = /-[A-Za-z0-9_-]{8}\.(js|mjs|css)$/;

function sendFile(req, res, filePath, isSpaFallback = false) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const fileName = path.basename(filePath);
  const isImmutable = !isSpaFallback && HASHED_ASSET_RE.test(fileName);
  const cacheControl = isImmutable
    ? 'public, max-age=31536000, immutable'
    : 'no-store, no-cache, must-revalidate';

  let asset;
  try {
    asset = getCachedOrReadAsset(filePath, isImmutable);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('404 Not Found');
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    Vary: 'Accept-Encoding',
    ...SECURITY_HEADERS
  };

  if (asset.br && /\bbr\b/.test(acceptEncoding)) {
    headers['Content-Encoding'] = 'br';
    headers['Content-Length'] = asset.br.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : asset.br);
    return;
  }

  if (asset.gzip && /\bgzip\b/.test(acceptEncoding)) {
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = asset.gzip.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : asset.gzip);
    return;
  }

  headers['Content-Length'] = asset.raw.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : asset.raw);
}

const server = http.createServer((req, res) => {
  const fullUrl = req.url || '/';
  const rawUrl = fullUrl.split('?')[0];

  if (rawUrl.startsWith('/api/') || rawUrl === '/api' || rawUrl.startsWith('/uploads/')) {
    const proxyReq = http.request(
      {
        hostname: BACKEND_HOST,
        port: BACKEND_PORT,
        path: fullUrl,
        method: req.method,
        headers: {
          ...req.headers,
          host: `${BACKEND_HOST}:${BACKEND_PORT}`
        }
      },
      proxyRes => {
        res.writeHead(proxyRes.statusCode || 502, {
          ...proxyRes.headers,
          ...SECURITY_HEADERS
        });
        proxyRes.pipe(res);
      }
    );
    proxyReq.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS });
      }
      res.end(JSON.stringify({ message: 'Backend service unavailable' }));
    });
    req.pipe(proxyReq);
    return;
  }

  let safePath;
  try {
    safePath = path.normalize(decodeURIComponent(rawUrl)).replace(/^(\.\.[/\\])+/, '');
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Bad Request');
    return;
  }

  const candidate = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!candidate.startsWith(DIST_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Forbidden');
    return;
  }

  fs.stat(candidate, (err, stat) => {
    if (!err && stat.isFile()) {
      sendFile(req, res, candidate, safePath === '/' || safePath === '/index.html');
      return;
    }

    const indexHtml = path.join(DIST_DIR, 'index.html');
    sendFile(req, res, indexHtml, true);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[Chat BLN SPA] Listening on http://${HOST}:${PORT} (Brotli/Gzip + OWASP headers enabled)`);
});
