"""
RÊVE FRENCH CAFÉ & TEA - DEV SERVER WITH SPA ROUTING FALLBACK
Phục vụ ứng dụng web tĩnh với cấu trúc URL thân thiện (không dùng # hay index.html):
  / -> index.html
  /thuc-don/ -> index.html
  /thuc-don/:categorySlug/ -> index.html
  /san-pham/:productSlug/ -> index.html
  /gio-hang/ -> cart.html
  /thanh-toan/ -> checkout.html
  /dang-nhap/ -> login.html
  /dang-ky/ -> register.html
"""

import http.server
import socketserver
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

ROUTES_MAP = {
    '/gio-hang': 'cart.html',
    '/gio-hang/': 'cart.html',
    '/thanh-toan': 'checkout.html',
    '/thanh-toan/': 'checkout.html',
    '/dang-nhap': 'login.html',
    '/dang-nhap/': 'login.html',
    '/dang-ky': 'register.html',
    '/dang-ky/': 'register.html',
    '/tai-khoan': 'account.html',
    '/tai-khoan/': 'account.html',
    '/admin': 'admin/index.html',
    '/admin/': 'admin/index.html',
    '/admin/login': 'admin/login.html',
    '/admin/login/': 'admin/login.html',
}

class ReveSPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_GET(self):
        # Extract path without query parameters
        req_path = self.path.split('?')[0]

        # 1. Direct file check on disk (css, js, images, icons, etc.)
        translated = self.translate_path(self.path)
        if os.path.isfile(translated):
            return super().do_GET()

        # 2. Specific routes mapping to distinct html files
        clean_path = req_path.rstrip('/')
        if clean_path in ROUTES_MAP:
            self.path = '/' + ROUTES_MAP[clean_path]
            return super().do_GET()
        if req_path in ROUTES_MAP:
            self.path = '/' + ROUTES_MAP[req_path]
            return super().do_GET()

        # 3. Admin subroutes fallback to admin/index.html
        if req_path.startswith('/admin'):
            self.path = '/admin/index.html'
            return super().do_GET()

        # 4. SPA Fallback for /, /thuc-don, /thuc-don/*, /san-pham/*, /phu-kien-reve/*
        if (req_path == '/' or 
            req_path.startswith('/thuc-don') or 
            req_path.startswith('/san-pham') or
            req_path.startswith('/phu-kien-reve')):
            self.path = '/index.html'
            return super().do_GET()

        # 5. Check if directory has an index.html
        if os.path.isdir(translated) and os.path.isfile(os.path.join(translated, 'index.html')):
            return super().do_GET()

        # 6. Default fallback to index.html for client-side routing
        self.path = '/index.html'
        return super().do_GET()

    def end_headers(self):
        # Disable aggressive caching in dev server
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

class ReveThreadingServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

def main():
    server = ReveThreadingServer(("", PORT), ReveSPAHandler)
    print(f"Rêve Dev Server running at http://localhost:{PORT}")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")

if __name__ == '__main__':
    main()
