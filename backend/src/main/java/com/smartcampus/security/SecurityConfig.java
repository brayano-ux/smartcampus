package com.smartcampus.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartcampus.config.AppProperties;
import com.smartcampus.config.KeycloakProperties;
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
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/** API sans état protégée par les jetons Keycloak (resource server OAuth2). */
@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties({AppProperties.class, KeycloakProperties.class})
public class SecurityConfig {

    private static final String[] PUBLIC_PATHS = {
        "/api/public/**", "/actuator/health", "/actuator/health/**",
        "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/error"
    };

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper objectMapper) throws Exception {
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
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(new KeycloakJwtAuthenticationConverter()))
                .authenticationEntryPoint(ProblemDetailSecurityHandlers.entryPoint(objectMapper))
                .accessDeniedHandler(ProblemDetailSecurityHandlers.accessDeniedHandler(objectMapper)))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(ProblemDetailSecurityHandlers.entryPoint(objectMapper))
                .accessDeniedHandler(ProblemDetailSecurityHandlers.accessDeniedHandler(objectMapper)))
            .headers(h -> h
                .contentSecurityPolicy(csp -> csp.policyDirectives(
                    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
                        + "script-src 'self' 'unsafe-inline'; frame-ancestors 'none'"))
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
