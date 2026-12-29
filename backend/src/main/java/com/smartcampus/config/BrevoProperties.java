package com.smartcampus.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Envoi d'e-mails transactionnels via l'API Brevo.
 * Si {@code apiKey} est vide, les e-mails sont journalisés avec le statut SKIPPED.
 */
@ConfigurationProperties(prefix = "smartcampus.brevo")
public record BrevoProperties(
        String apiKey,
        @DefaultValue("no-reply@smartcampus.local") String senderEmail,
        @DefaultValue("SmartCampus") String senderName,
        @DefaultValue("https://api.brevo.com/v3") String apiUrl) {

    public boolean enabled() {
        return apiKey != null && !apiKey.isBlank();
    }
}
