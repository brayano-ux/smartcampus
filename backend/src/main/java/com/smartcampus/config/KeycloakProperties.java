package com.smartcampus.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Connexion à Keycloak.
 *
 * @param serverUrl           URL de base de Keycloak (appels Admin API)
 * @param realm               realm SmartCampus
 * @param issuerUri           émetteur attendu dans les jetons (claim iss)
 * @param jwkSetUri           URL des clés publiques (peut différer de l'émetteur en Docker)
 * @param backendClientId     client confidentiel « compte de service » de l'API
 * @param backendClientSecret secret de ce client
 * @param frontendClientId    client public Angular (redirections des e-mails d'action)
 */
@ConfigurationProperties(prefix = "smartcampus.keycloak")
public record KeycloakProperties(
        @DefaultValue("http://localhost:8180") String serverUrl,
        @DefaultValue("smartcampus") String realm,
        String issuerUri,
        String jwkSetUri,
        @DefaultValue("smartcampus-backend") String backendClientId,
        String backendClientSecret,
        @DefaultValue("smartcampus-frontend") String frontendClientId) {

    public String effectiveIssuerUri() {
        return hasText(issuerUri) ? issuerUri : trimSlash(serverUrl) + "/realms/" + realm;
    }

    public String effectiveJwkSetUri() {
        return hasText(jwkSetUri) ? jwkSetUri : effectiveIssuerUri() + "/protocol/openid-connect/certs";
    }

    public String tokenUri() {
        return trimSlash(serverUrl) + "/realms/" + realm + "/protocol/openid-connect/token";
    }

    public String adminRealmUri() {
        return trimSlash(serverUrl) + "/admin/realms/" + realm;
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static String trimSlash(String s) {
        return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
    }
}
