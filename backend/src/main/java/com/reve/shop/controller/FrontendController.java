package com.reve.shop.controller;

import com.reve.shop.config.FrontendWebConfig;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

@Controller
public class FrontendController {

    private static final Map<String, String> EXACT_ROUTES = Map.ofEntries(
            Map.entry("/", "pages/index.html"),
            Map.entry("/index.html", "pages/index.html"),
            Map.entry("/gio-hang", "pages/cart.html"),
            Map.entry("/cart.html", "pages/cart.html"),
            Map.entry("/thanh-toan", "pages/checkout.html"),
            Map.entry("/checkout.html", "pages/checkout.html"),
            Map.entry("/dang-nhap", "pages/login.html"),
            Map.entry("/login.html", "pages/login.html"),
            Map.entry("/dang-ky", "pages/register.html"),
            Map.entry("/register.html", "pages/register.html"),
            Map.entry("/tai-khoan", "pages/account.html"),
            Map.entry("/account.html", "pages/account.html"),
            Map.entry("/menu.html", "pages/menu.html"),
            Map.entry("/about.html", "pages/about.html"),
            Map.entry("/contact.html", "pages/contact.html"),
            Map.entry("/chinh-sach-van-chuyen", "pages/shipping-policy.html"),
            Map.entry("/shipping-policy.html", "pages/shipping-policy.html"),
            Map.entry("/chinh-sach-doi-tra", "pages/return-policy.html"),
            Map.entry("/return-policy.html", "pages/return-policy.html"),
            Map.entry("/chinh-sach-bao-mat", "pages/privacy-policy.html"),
            Map.entry("/privacy-policy.html", "pages/privacy-policy.html"),
            Map.entry("/dieu-khoan-su-dung", "pages/terms-of-service.html"),
            Map.entry("/terms-of-service.html", "pages/terms-of-service.html"),
            Map.entry("/admin", "admin/index.html"),
            Map.entry("/admin/login", "admin/login.html")
    );

    private ResponseEntity<Resource> serveFile(String relativePath, MediaType mediaType) {
        Path file = FrontendWebConfig.resolveFrontendDir().resolve(relativePath).normalize();
        if (!Files.isRegularFile(file)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(mediaType)
                .body(new FileSystemResource(file));
    }

    @GetMapping({
            "/", "/index.html",
            "/gio-hang", "/gio-hang/", "/cart.html",
            "/thanh-toan", "/thanh-toan/", "/checkout.html",
            "/dang-nhap", "/dang-nhap/", "/login.html",
            "/dang-ky", "/dang-ky/", "/register.html",
            "/tai-khoan", "/tai-khoan/", "/account.html",
            "/menu.html", "/about.html", "/contact.html",
            "/chinh-sach-van-chuyen", "/chinh-sach-van-chuyen/", "/shipping-policy.html",
            "/chinh-sach-doi-tra", "/chinh-sach-doi-tra/", "/return-policy.html",
            "/chinh-sach-bao-mat", "/chinh-sach-bao-mat/", "/privacy-policy.html",
            "/dieu-khoan-su-dung", "/dieu-khoan-su-dung/", "/terms-of-service.html",
            "/admin", "/admin/", "/admin/login", "/admin/login/"
    })
    public ResponseEntity<Resource> serveExactRoute(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String normalized = uri.length() > 1 && uri.endsWith("/") ? uri.substring(0, uri.length() - 1) : uri;
        String target = EXACT_ROUTES.getOrDefault(normalized, "pages/index.html");
        return serveFile(target, MediaType.TEXT_HTML);
    }

    @GetMapping({"/thuc-don", "/thuc-don/**", "/san-pham", "/san-pham/**", "/phu-kien-reve", "/phu-kien-reve/**"})
    public ResponseEntity<Resource> serveMenuRoutes() {
        return serveFile("pages/menu.html", MediaType.TEXT_HTML);
    }

    @GetMapping({"/gioi-thieu", "/gioi-thieu/**"})
    public ResponseEntity<Resource> serveAboutRoute() {
        return serveFile("pages/about.html", MediaType.TEXT_HTML);
    }

    @GetMapping({"/lien-he", "/lien-he/**"})
    public ResponseEntity<Resource> serveContactRoute() {
        return serveFile("pages/contact.html", MediaType.TEXT_HTML);
    }

    @GetMapping({"/admin/{route:[a-z0-9-]+}", "/admin/{route:[a-z0-9-]+}/"})
    public ResponseEntity<Resource> serveAdminSpaRoute() {
        return serveFile("admin/index.html", MediaType.TEXT_HTML);
    }

    @GetMapping({"/Reve_logo.png", "/assets/images/Reve_logo.png"})
    public ResponseEntity<Resource> serveLogo() {
        return serveFile("assets/Reve_logo.png", MediaType.IMAGE_PNG);
    }
}
