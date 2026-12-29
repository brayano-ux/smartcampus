package com.smartcampus.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Paramètres généraux de l'application.
 *
 * @param frontendUrl    URL publique du frontend Angular (liens dans les e-mails)
 * @param corsAllowedOrigins origines autorisées (CORS_ALLOWED_ORIGINS, séparées par des virgules)
 * @param timezone       fuseau horaire d'affichage (e-mails)
 */
@ConfigurationProperties(prefix = "smartcampus")
public record AppProperties(
        @DefaultValue("http://localhost:4200") String frontendUrl,
        @DefaultValue("http://localhost:4200") List<String> corsAllowedOrigins,
        @DefaultValue("Africa/Douala") String timezone) {
}
