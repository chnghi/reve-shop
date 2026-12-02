"""
Dev server phục vụ frontend và rewrite URL thân thiện (SPA fallback)
"""

import http.server
import socketserver
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 3000

# Thư mục gốc dự án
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
    '/thuc-don': 'pages/menu.html',
    '/thuc-don/': 'pages/menu.html',
    '/phu-kien-reve': 'pages/menu.html',
    '/phu-kien-reve/': 'pages/menu.html',
    '/gioi-thieu': 'pages/about.html',
    '/gioi-thieu/': 'pages/about.html',
    '/lien-he': 'pages/contact.html',
    '/lien-he/': 'pages/contact.html',
    '/chinh-sach-van-chuyen': 'pages/shipping-policy.html',
    '/chinh-sach-van-chuyen/': 'pages/shipping-policy.html',
    '/chinh-sach-doi-tra': 'pages/return-policy.html',
    '/chinh-sach-doi-tra/': 'pages/return-policy.html',
    '/chinh-sach-bao-mat': 'pages/privacy-policy.html',
    '/chinh-sach-bao-mat/': 'pages/privacy-policy.html',
    '/dieu-khoan-su-dung': 'pages/terms-of-service.html',
    '/dieu-khoan-su-dung/': 'pages/terms-of-service.html',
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

        # Map favicon / logo
        clean_path = req_path.rstrip('/')
        if req_path in ('/Reve_logo.png', '/assets/images/Reve_logo.png') or clean_path in ('/Reve_logo.png', '/assets/images/Reve_logo.png'):
            self.path = '/assets/Reve_logo.png'
            return super().do_GET()

        # Map URL thân thiện vào file HTML tương ứng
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

        # Route con trong trang admin
        if req_path.startswith('/admin') and not os.path.isfile(self.translate_path(self.path)):
            self.path = '/admin/index.html'
            return super().do_GET()

        # Trả về trực tiếp nếu file tĩnh tồn tại
        translated = self.translate_path(self.path)
        if os.path.isfile(translated):
            return super().do_GET()

        # Xử lý đường dẫn assets
        if req_path.startswith('/assets/'):
            asset_target = os.path.join(FRONTEND_DIR, req_path.lstrip('/'))
            if os.path.isfile(asset_target):
                self.path = req_path
                return super().do_GET()

        # Request assets từ route con (như /thuc-don/assets/...)
        if '/assets/' in req_path:
            clean_asset = req_path[req_path.find('/assets/'):]
            asset_target = os.path.join(FRONTEND_DIR, clean_asset.lstrip('/'))
            if os.path.isfile(asset_target):
                self.path = clean_asset
                return super().do_GET()

        # Điều hướng danh mục thực đơn và chi tiết sản phẩm
        if (req_path.startswith('/thuc-don') or
            req_path.startswith('/san-pham') or
            req_path.startswith('/phu-kien-reve')):
            self.path = '/pages/menu.html'
            return super().do_GET()

        # Điều hướng Giới thiệu
        if req_path.startswith('/gioi-thieu'):
            self.path = '/pages/about.html'
            return super().do_GET()

        # Điều hướng Liên hệ
        if req_path.startswith('/lien-he'):
            self.path = '/pages/contact.html'
            return super().do_GET()

        # Trang chủ
        if req_path == '/' or req_path == '':
            self.path = '/pages/index.html'
            return super().do_GET()

        # Mặc định trả về index.html
        self.path = '/pages/index.html'
        return super().do_GET()

    def end_headers(self):
        # Tắt cache trình duyệt khi dev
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
