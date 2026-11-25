import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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

function sendFile(res, filePath, isSpaFallback = false) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = isSpaFallback || ext === '.html' || ext === '.webmanifest'
    ? 'no-store, no-cache, must-revalidate'
    : 'public, max-age=31536000, immutable';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const fullUrl = req.url || '/';
  const rawUrl = fullUrl.split('?')[0];

  // Proxy /api/* và /uploads/* trực tiếp sang Spring Boot (127.0.0.1:8088) khi truy cập qua cổng 4200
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
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );
    proxyReq.on('error', () => {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ status: 502, message: 'Backend Spring Boot (8088) chưa phản hồi.' }));
    });
    req.pipe(proxyReq);
    return;
  }

  let safeSubPath = '/';
  try {
    safeSubPath = decodeURIComponent(rawUrl);
  } catch {
    safeSubPath = '/';
  }

  const candidate = path.normalize(path.join(DIST_DIR, safeSubPath));
  if (!candidate.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate, false);
    return;
  }

  // Fallback Angular Router SPA (/login, /register, /forgot-password, /chat) -> index.html
  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtml)) {
    sendFile(res, indexHtml, true);
  } else {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Production build missing. Run: npm run build');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[Chat BLN Production Web] Listening on http://${HOST}:${PORT} -> ${DIST_DIR}`);
});
