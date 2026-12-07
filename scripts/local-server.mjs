import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const FRONTEND_DIR = path.resolve('frontend');
const BACKEND_ORIGIN = 'http://127.0.0.1:8081';
const PORT = 8080;

const ROUTE_MAP = {
  '/': 'pages/index.html',
  '/index.html': 'pages/index.html',
  '/thuc-don': 'pages/menu.html',
  '/thuc-don/': 'pages/menu.html',
  '/gio-hang': 'pages/cart.html',
  '/gio-hang/': 'pages/cart.html',
  '/thanh-toan': 'pages/checkout.html',
  '/thanh-toan/': 'pages/checkout.html',
  '/dang-nhap': 'pages/login.html',
  '/dang-nhap/': 'pages/login.html',
  '/dang-ky': 'pages/register.html',
  '/dang-ky/': 'pages/register.html',
  '/tai-khoan': 'pages/account.html',
  '/tai-khoan/': 'pages/account.html',
  '/gioi-thieu': 'pages/about.html',
  '/gioi-thieu/': 'pages/about.html',
  '/lien-he': 'pages/contact.html',
  '/lien-he/': 'pages/contact.html',
  '/admin': 'admin/index.html',
  '/admin/': 'admin/index.html'
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath.startsWith('/api/')) {
      const target = `${BACKEND_ORIGIN}${req.url}`;
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = { ...req.headers };
      delete headers.host;
      delete headers.origin;
      delete headers.referer;
      headers['accept-encoding'] = 'identity';
      const up = await fetch(target, { method: req.method, headers, body });
      const outHeaders = {};
      up.headers.forEach((v, k) => {
        const lk = k.toLowerCase();
        if (lk !== 'transfer-encoding' && lk !== 'content-encoding' && lk !== 'content-length') {
          outHeaders[k] = v;
        }
      });
      const buf = Buffer.from(await up.arrayBuffer());
      outHeaders['content-length'] = String(buf.length);
      res.writeHead(up.status, outHeaders);
      res.end(buf);
      return;
    }

    let rel = ROUTE_MAP[urlPath];
    if (!rel) {
      if (/^\/thuc-don(\/|$)/.test(urlPath) && !path.extname(urlPath)) {
        rel = 'pages/menu.html';
      } else if (/^\/admin(\/|$)/.test(urlPath) && !path.extname(urlPath)) {
        rel = 'admin/index.html';
      } else {
        rel = urlPath.replace(/^\/+/, '');
      }
    }
    let filePath = path.join(FRONTEND_DIR, rel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      const htmlFallback = path.join(FRONTEND_DIR, 'pages', path.basename(rel) + '.html');
      if (fs.existsSync(htmlFallback)) filePath = htmlFallback;
      else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found: ' + urlPath);
        return;
      }
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ code: 502, message: err.message }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`REVE_LOCAL_PROXY_READY http://127.0.0.1:${PORT}`);
});
