"""
RÊVE FRENCH CAFÉ & TEA - STANDARDIZED DEV SERVER
Phục vụ ứng dụng frontend theo cấu trúc module mới với SPA Routing Fallback:
  / -> frontend/pages/index.html
  /thuc-don/ -> frontend/pages/index.html (SPA)
  /gio-hang/ -> frontend/pages/cart.html
  /thanh-toan/ -> frontend/pages/checkout.html
  /tai-khoan/ -> frontend/pages/account.html
  /dang-nhap/ -> frontend/pages/login.html
  /dang-ky/ -> frontend/pages/register.html
  /admin/ -> frontend/admin/index.html
  /admin/login/ -> frontend/admin/login.html
  /assets/* -> frontend/assets/*
  /css/* -> frontend/css/*
  /js/* -> frontend/js/*
"""

import http.server
import socketserver
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 3000

# Resolve paths
TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.abspath(os.path.join(TOOLS_DIR, '..'))
FRONTEND_DIR = os.path.join(BASE_DIR, 'frontend')

ROUTES_MAP = {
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
    '/admin': 'admin/index.html',
    '/admin/': 'admin/index.html',
    '/admin/login': 'admin/login.html',
    '/admin/login/': 'admin/login.html',
}

class ReveFrontendHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=FRONTEND_DIR, **kwargs)

    def do_GET(self):
        req_path = self.path.split('?')[0]

        # 1. Check exact route mappings (Pages & Admin)
        clean_path = req_path.rstrip('/')
        if req_path == '/Reve_logo.png' or clean_path == '/Reve_logo.png':
            self.path = '/assets/Reve_logo.png'
            return super().do_GET()

        if clean_path in ROUTES_MAP:
            target = os.path.join(FRONTEND_DIR, ROUTES_MAP[clean_path])
            if os.path.isfile(target):
                self.path = '/' + ROUTES_MAP[clean_path]
                return super().do_GET()
        if req_path in ROUTES_MAP:
            target = os.path.join(FRONTEND_DIR, ROUTES_MAP[req_path])
            if os.path.isfile(target):
                self.path = '/' + ROUTES_MAP[req_path]
                return super().do_GET()

        # 2. Admin subroutes fallback
        if req_path.startswith('/admin') and not os.path.isfile(self.translate_path(self.path)):
            self.path = '/admin/index.html'
            return super().do_GET()

        # 3. Direct file checks inside frontend directory
        translated = self.translate_path(self.path)
        if os.path.isfile(translated):
            return super().do_GET()

        # 4. Check if translated path is inside frontend/assets/
        if req_path.startswith('/assets/'):
            asset_target = os.path.join(FRONTEND_DIR, req_path.lstrip('/'))
            if os.path.isfile(asset_target):
                self.path = req_path
                return super().do_GET()

        # 5. Check if requested under subpath like /thuc-don/assets/... or /gio-hang/assets/...
        if '/assets/' in req_path:
            clean_asset = req_path[req_path.find('/assets/'):]
            asset_target = os.path.join(FRONTEND_DIR, clean_asset.lstrip('/'))
            if os.path.isfile(asset_target):
                self.path = clean_asset
                return super().do_GET()

        # 6. SPA Fallback for Storefront routes
        if (req_path == '/' or 
            req_path.startswith('/thuc-don') or 
            req_path.startswith('/san-pham') or
            req_path.startswith('/phu-kien-reve')):
            self.path = '/pages/index.html'
            return super().do_GET()

        # 7. Default fallback to pages/index.html
        self.path = '/pages/index.html'
        return super().do_GET()

    def end_headers(self):
        # Disable caching in dev server
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

class ReveThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

def main():
    server = ReveThreadingServer(("", PORT), ReveFrontendHandler)
    print(f"Rêve Dev Server running at http://localhost:{PORT} (Serving: {FRONTEND_DIR})")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")

if __name__ == '__main__':
    main()
