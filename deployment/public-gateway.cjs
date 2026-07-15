const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PUBLIC_GATEWAY_PORT || 8088);
const API_TARGET = process.env.API_TARGET || 'http://127.0.0.1:4000';
const DIST_DIR = path.resolve(__dirname, '../apps/web/dist');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ico': 'image/x-icon'
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const extension = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': contentTypes[extension] || 'application/octet-stream',
      'Cache-Control': filePath.endsWith('index.html') ? 'no-store' : 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    res.end(content);
  });
}

function proxyToApi(req, res) {
  const targetUrl = new URL(req.url, API_TARGET);
  const proxyReq = http.request(
    targetUrl,
    {
      method: req.method,
      headers: {
        ...req.headers,
        host: targetUrl.host,
        origin: API_TARGET
      }
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, {
        ...proxyRes.headers,
        'Access-Control-Allow-Origin': '*'
      });
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ message: 'API local no disponible' }));
  });

  req.pipe(proxyReq);
}

function hasApiAccess(req) {
  if (!req.url) return false;
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/health') return true;
  if (url.pathname === '/api/auth/login') return true;
  const authorization = String(req.headers.authorization || '');
  if (authorization.startsWith('Bearer ')) return true;
  if (url.pathname === '/api/simulator/stream' && url.searchParams.get('token')) return true;
  return false;
}

http.createServer((req, res) => {
  if (!req.url) {
    res.writeHead(400);
    res.end();
    return;
  }

  if (req.url.startsWith('/api/') || req.url === '/health') {
    if (!hasApiAccess(req)) {
      res.writeHead(401, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify({ message: 'Acceso no autorizado' }));
      return;
    }
    proxyToApi(req, res);
    return;
  }

  const cleanPath = decodeURIComponent(req.url.split('?')[0]);
  const requestedPath = path.normalize(path.join(DIST_DIR, cleanPath));
  if (!requestedPath.startsWith(DIST_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const filePath = fs.existsSync(requestedPath) && fs.statSync(requestedPath).isFile()
    ? requestedPath
    : path.join(DIST_DIR, 'index.html');
  sendFile(res, filePath);
}).listen(PORT, '0.0.0.0', () => {
  console.log(`INCORP public gateway listening on http://localhost:${PORT}`);
  console.log(`Proxying API requests to ${API_TARGET}`);
});
