package com.smartcampus.auth.keycloak;

import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.ExternalServiceException;
import com.smartcampus.config.AppProperties;
import com.smartcampus.config.KeycloakProperties;
import com.smartcampus.user.Role;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Client minimal de l'Admin REST API Keycloak, authentifié par le compte de service
 * {@code smartcampus-backend} (grant client_credentials).
 */
@Slf4j
@Component
public class KeycloakAdminClient {

    private static final long TOKEN_EXPIRY_MARGIN_SECONDS = 30;
    private static final int ACTION_LIFESPAN_SECONDS = 86_400;

    private final KeycloakProperties properties;
    private final AppProperties appProperties;
    private final RestClient restClient;

    private volatile String cachedToken;
    private volatile Instant cachedTokenExpiry = Instant.EPOCH;

    public KeycloakAdminClient(KeycloakProperties properties, AppProperties appProperties,
                               ClientHttpRequestFactory outboundRequestFactory) {
        this.properties = properties;
        this.appProperties = appProperties;
        this.restClient = RestClient.builder().requestFactory(outboundRequestFactory).build();
    }

    /**
     * Crée un utilisateur (e-mail = identifiant). Si {@code password} est nul, aucun mot de passe n'est défini
     * (l'utilisateur le choisira via l'e-mail d'action).
     *
     * @return l'identifiant Keycloak du nouvel utilisateur
     */
    public UUID createUser(String email, String firstName, String lastName, String password) {
        Map<String, Object> body = new HashMap<>();
        body.put("username", email);
        body.put("email", email);
        body.put("firstName", firstName);
        body.put("lastName", lastName);
        body.put("enabled", true);
        body.put("emailVerified", false);
        if (password != null) {
            body.put("credentials", List.of(Map.of("type", "password", "value", password, "temporary", false)));
        }
        try {
            ResponseEntity<Void> response = restClient.post()
                    .uri(properties.adminRealmUri() + "/users")
                    .headers(this::authorize)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
            URI location = response.getHeaders().getLocation();
            if (location == null) {
                throw new ExternalServiceException("Keycloak n'a pas renvoyé l'identifiant du compte créé");
            }
            String path = location.getPath();
            return UUID.fromString(path.substring(path.lastIndexOf('/') + 1));
        } catch (HttpClientErrorException.Conflict e) {
            throw new ConflictException("Compte existant", "Un compte existe déjà avec l'adresse « " + email + " »");
        } catch (HttpClientErrorException.BadRequest e) {
            throw new com.smartcampus.common.exception.BadRequestException(
                    "Keycloak a refusé le compte : " + extractError(e));
        } catch (RestClientException e) {
            throw failure("création du compte", e);
        }
    }

    public void assignRealmRole(UUID userId, Role role) {
        try {
            Map<String, Object> representation = restClient.get()
                    .uri(properties.adminRealmUri() + "/roles/" + role.name())
                    .headers(this::authorize)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() { });
            restClient.post()
                    .uri(properties.adminRealmUri() + "/users/" + userId + "/role-mappings/realm")
                    .headers(this::authorize)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.of(representation))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            throw failure("attribution du rôle " + role, e);
        }
    }

    /** Envoie (par le SMTP de Keycloak) l'e-mail « définir votre mot de passe », valable 24 h. */
    public void sendUpdatePasswordEmail(UUID userId) {
        try {
            restClient.put()
                    .uri(properties.adminRealmUri() + "/users/{id}/execute-actions-email"
                                    + "?lifespan={lifespan}&client_id={client}&redirect_uri={redirect}",
                            userId, ACTION_LIFESPAN_SECONDS, properties.frontendClientId(), appProperties.frontendUrl())
                    .headers(this::authorize)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.of("UPDATE_PASSWORD"))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            throw failure("envoi de l'e-mail de définition du mot de passe", e);
        }
    }

    public void setEnabled(UUID userId, boolean enabled) {
        try {
            restClient.put()
                    .uri(properties.adminRealmUri() + "/users/" + userId)
                    .headers(this::authorize)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("enabled", enabled))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            throw failure(enabled ? "activation du compte" : "désactivation du compte", e);
        }
    }

    /** Suppression (compensation si l'enregistrement en base échoue). N'échoue jamais. */
    public void deleteUserQuietly(UUID userId) {
        try {
            restClient.delete()
                    .uri(properties.adminRealmUri() + "/users/" + userId)
                    .headers(this::authorize)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RuntimeException e) {
            log.error("Compensation impossible : le compte Keycloak {} n'a pas pu être supprimé", userId, e);
        }
    }

    private void authorize(HttpHeaders headers) {
        headers.setBearerAuth(serviceAccountToken());
    }

    private synchronized String serviceAccountToken() {
        if (cachedToken != null && Instant.now().isBefore(cachedTokenExpiry)) {
            return cachedToken;
        }
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", properties.backendClientId());
        form.add("client_secret", properties.backendClientSecret() == null ? "" : properties.backendClientSecret());
        try {
            Map<String, Object> token = restClient.post()
                    .uri(properties.tokenUri())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() { });
            if (token == null || token.get("access_token") == null) {
                throw new ExternalServiceException("Réponse de jeton Keycloak invalide");
            }
            long expiresIn = token.get("expires_in") instanceof Number n ? n.longValue() : 60;
            cachedToken = token.get("access_token").toString();
            cachedTokenExpiry = Instant.now().plusSeconds(Math.max(0, expiresIn - TOKEN_EXPIRY_MARGIN_SECONDS));
            return cachedToken;
        } catch (RestClientException e) {
            throw failure("authentification du compte de service", e);
        }
    }

    private ExternalServiceException failure(String action, RestClientException e) {
        log.error("Keycloak : échec de l'opération « {} »", action, e);
        if (e instanceof HttpClientErrorException.Unauthorized) {
            cachedToken = null;
        }
        return new ExternalServiceException("Keycloak : échec de l'opération « " + action + " »");
    }

    private static String extractError(HttpClientErrorException e) {
        List<String> parts = new ArrayList<>();
        String body = e.getResponseBodyAsString();
        if (!body.isBlank()) {
            parts.add(body);
        } else {
            parts.add(HttpStatus.valueOf(e.getStatusCode().value()).getReasonPhrase());
        }
        return String.join(" ", parts);
    }
}
