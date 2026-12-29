package com.smartcampus.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartcampus.config.AppProperties;
import com.smartcampus.config.KeycloakProperties;
import java.net.URI;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * API sans état protégée par les jetons Keycloak (resource server OAuth2).
 * Le même service sert aussi le frontend Angular : tout ce qui n'est pas /api ni /actuator est public
 * (fichiers statiques de la SPA), l'API reste entièrement protégée.
 */
@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties({AppProperties.class, KeycloakProperties.class})
public class SecurityConfig {

    private static final String[] PUBLIC_PATHS = {
        "/api/public/**", "/actuator/health", "/actuator/health/**",
        "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/error"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper objectMapper,
                                                   KeycloakProperties keycloak) throws Exception {
        String keycloakOrigin = origin(keycloak.effectiveIssuerUri());
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> { })
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers(PUBLIC_PATHS).permitAll()
                .requestMatchers("/api/**", "/actuator/**").authenticated()
                .anyRequest().permitAll())
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(new KeycloakJwtAuthenticationConverter()))
                .authenticationEntryPoint(ProblemDetailSecurityHandlers.entryPoint(objectMapper))
                .accessDeniedHandler(ProblemDetailSecurityHandlers.accessDeniedHandler(objectMapper)))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(ProblemDetailSecurityHandlers.entryPoint(objectMapper))
                .accessDeniedHandler(ProblemDetailSecurityHandlers.accessDeniedHandler(objectMapper)))
            .headers(h -> h
                // La SPA appelle Keycloak (jetons) et l'ouvre en iframe (silent-check-sso) : seule cette origine
                // est autorisée en plus du service lui-même. Polices : Google Fonts (Inter).
                .contentSecurityPolicy(csp -> csp.policyDirectives(String.join("; ",
                    "default-src 'self'",
                    "script-src 'self' 'unsafe-inline'",
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                    "font-src 'self' data: https://fonts.gstatic.com",
                    "img-src 'self' data:",
                    "connect-src 'self' " + keycloakOrigin,
                    "frame-src 'self' " + keycloakOrigin,
                    "frame-ancestors 'self'",
                    "base-uri 'self'",
                    "object-src 'none'")))
                .frameOptions(frame -> frame.sameOrigin())
                .referrerPolicy(r -> r.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31536000)));
        return http.build();
    }

    /**
     * Les clés sont lues sur {@code jwk-set-uri} (réseau interne en Docker) mais l'émetteur est
     * validé contre {@code issuer-uri} (URL publique vue par le navigateur).
     */
    @Bean
    public JwtDecoder jwtDecoder(KeycloakProperties keycloak) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(keycloak.effectiveJwkSetUri()).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(keycloak.effectiveIssuerUri()));
        return decoder;
    }

    /** Origine (schéma://hôte[:port]) d'une URL, ex. https://smartcampus-auth.onrender.com. */
    static String origin(String url) {
        URI uri = URI.create(url);
        return uri.getScheme() + "://" + uri.getHost() + (uri.getPort() > 0 ? ":" + uri.getPort() : "");
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(AppProperties app) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(app.corsAllowedOrigins().stream().map(String::trim)
                .filter(s -> !s.isEmpty()).toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "X-Requested-With"));
        config.setExposedHeaders(List.of("Location"));
        config.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
