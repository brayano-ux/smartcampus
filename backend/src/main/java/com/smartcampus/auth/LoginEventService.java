package com.smartcampus.auth;

import com.smartcampus.email.EmailService;
import com.smartcampus.user.AppUser;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Enregistre une connexion une seule fois par session Keycloak et envoie alors l'alerte « nouvelle connexion ».
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LoginEventService {

    static final int MAX_USER_AGENT = 400;
    static final int MAX_IP = 64;

    private final LoginEventRepository loginEventRepository;
    private final EmailService emailService;

    /** @return {@code true} si la session était nouvelle (e-mail envoyé). */
    @Transactional
    public boolean record(AppUser user, Jwt jwt, String ip, String userAgent) {
        String sessionId = resolveSessionId(jwt);
        if (sessionId == null) {
            log.warn("Jeton sans sid/session_state/jti : connexion non journalisée pour {}", user.getEmail());
            return false;
        }
        if (loginEventRepository.existsBySessionId(sessionId)) {
            return false;
        }
        LoginEvent event = new LoginEvent();
        event.setUser(user);
        event.setSessionId(sessionId);
        event.setIpAddress(truncate(ip, MAX_IP));
        event.setUserAgent(truncate(userAgent, MAX_USER_AGENT));
        event.setLoggedAt(Instant.now());
        try {
            loginEventRepository.saveAndFlush(event);
        } catch (DataIntegrityViolationException e) {
            // appel concurrent pour la même session : déjà enregistrée
            return false;
        }
        emailService.sendLoginAlert(user.getEmail(), user.getFirstName(), event.getLoggedAt(),
                event.getIpAddress(), event.getUserAgent());
        return true;
    }

    static String resolveSessionId(Jwt jwt) {
        for (String claim : new String[] {"sid", "session_state", "jti"}) {
            String value = jwt.getClaimAsString(claim);
            if (value != null && !value.isBlank()) {
                return truncate(value, 100);
            }
        }
        return null;
    }

    static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() > max ? value.substring(0, max) : value;
    }
}
