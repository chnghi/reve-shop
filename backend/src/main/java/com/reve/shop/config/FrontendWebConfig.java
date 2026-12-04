package com.reve.shop.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class FrontendWebConfig implements WebMvcConfigurer {

    public static Path resolveFrontendDir() {
        Path fromBackend = Paths.get("..", "frontend").toAbsolutePath().normalize();
        if (Files.isDirectory(fromBackend)) {
            return fromBackend;
        }
        Path fromRoot = Paths.get("frontend").toAbsolutePath().normalize();
        if (Files.isDirectory(fromRoot)) {
            return fromRoot;
        }
        return fromBackend;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String baseUri = resolveFrontendDir().toUri().toString();
        if (!baseUri.endsWith("/")) {
            baseUri += "/";
        }
        CacheControl noCache = CacheControl.noStore();

        registry.addResourceHandler("/assets/**")
                .addResourceLocations(baseUri + "assets/")
                .setCacheControl(noCache);
        registry.addResourceHandler("/css/**")
                .addResourceLocations(baseUri + "css/")
                .setCacheControl(noCache);
        registry.addResourceHandler("/js/**")
                .addResourceLocations(baseUri + "js/")
                .setCacheControl(noCache);
        registry.addResourceHandler("/pages/**")
                .addResourceLocations(baseUri + "pages/")
                .setCacheControl(noCache);
        registry.addResourceHandler("/admin/**")
                .addResourceLocations(baseUri + "admin/")
                .setCacheControl(noCache);
    }
}
