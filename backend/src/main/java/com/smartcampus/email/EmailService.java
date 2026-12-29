package com.smartcampus.email;

import com.smartcampus.common.AfterCommit;
import com.smartcampus.config.AppProperties;
import com.smartcampus.config.KeycloakProperties;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Façade d'envoi d'e-mails : rend le modèle, puis délègue l'envoi asynchrone
 * <b>après</b> la validation de la transaction courante. Ne lève jamais d'exception vers l'appelant.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final EmailTemplateRenderer renderer;
    private final BrevoEmailSender sender;
    private final AppProperties appProperties;
    private final KeycloakProperties keycloakProperties;

    public void sendWelcome(String email, String firstName, String programLabel) {
        send(email, firstName, EmailTemplate.WELCOME, Map.of(
                "firstName", firstName,
                "program", programLabel));
    }

    public void sendLoginAlert(String email, String firstName, Instant at, String ip, String userAgent) {
        DateTimeFormatter date = DateTimeFormatter.ofPattern("EEEE d MMMM yyyy", Locale.FRENCH)
                .withZone(zone());
        DateTimeFormatter time = DateTimeFormatter.ofPattern("HH:mm", Locale.FRENCH).withZone(zone());
        send(email, firstName, EmailTemplate.LOGIN_ALERT, Map.of(
                "firstName", firstName,
                "date", date.format(at),
                "time", time.format(at),
                "timezone", appProperties.timezone(),
                "ip", ip == null ? "inconnue" : ip,
                "userAgent", userAgent == null ? "inconnu" : userAgent,
                "securityUrl", keycloakProperties.effectiveIssuerUri() + "/account/account-security/signing-in"));
    }

    public void sendAccountCreated(String email, String firstName, String roleLabel) {
        send(email, firstName, EmailTemplate.ACCOUNT_CREATED, Map.of(
                "firstName", firstName,
                "email", email,
                "role", roleLabel));
    }

    public void sendEnrollmentValidated(String email, String firstName, String matricule, String level,
                                        String academicYear) {
        send(email, firstName, EmailTemplate.ENROLLMENT_VALIDATED, Map.of(
                "firstName", firstName,
                "matricule", matricule,
                "level", level,
                "academicYear", academicYear));
    }

    void send(String to, String toName, EmailTemplate template, Map<String, String> variables) {
        try {
            Map<String, String> vars = new HashMap<>(variables);
            vars.put("frontendUrl", appProperties.frontendUrl());
            vars.put("year", String.valueOf(java.time.Year.now(zone()).getValue()));
            String html = renderer.render(template, vars);
            AfterCommit.run(() -> dispatch(to, toName, template, html));
        } catch (RuntimeException e) {
            log.error("Préparation de l'e-mail {} pour {} impossible", template, to, e);
        }
    }

    private void dispatch(String to, String toName, EmailTemplate template, String html) {
        try {
            sender.send(to, toName, template, html);
        } catch (RuntimeException e) {
            log.error("Envoi de l'e-mail {} à {} impossible", template, to, e);
        }
    }

    private ZoneId zone() {
        return ZoneId.of(appProperties.timezone());
    }
}
