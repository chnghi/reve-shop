package com.reve.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;

@SpringBootApplication
@EnableMethodSecurity
public class ReveShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReveShopApplication.class, args);
    }
}
