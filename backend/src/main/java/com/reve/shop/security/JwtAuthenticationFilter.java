package com.reve.shop.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserAccountPrincipalService principalService;

    public JwtAuthenticationFilter(JwtService jwtService, UserAccountPrincipalService principalService) {
        this.jwtService = jwtService;
        this.principalService = principalService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = header.substring(7).trim();
        if (token.isEmpty()) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            io.jsonwebtoken.Claims claims = jwtService.parseClaims(token);
            String username = claims.getSubject();
            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                Object scopeIdObj = claims.get("scopeId");
                Long scopeId = scopeIdObj instanceof Number n ? n.longValue() : null;
                java.util.Optional<UserPrincipal> loaded = scopeId != null
                        ? principalService.loadByUsernameAndScopeId(username, scopeId)
                        : principalService.loadByUsernameOrEmail(username);
                loaded.ifPresent(principal -> {
                    if ("ACTIVE".equalsIgnoreCase(principal.getStatus())) {
                        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                principal, null, principal.getAuthorities()
                        );
                        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    }
                });
            }
        } catch (Exception ignored) {
            // Invalid/expired JWT -> leave SecurityContext unauthenticated
        }

        filterChain.doFilter(request, response);
    }
}
