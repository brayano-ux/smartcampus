package com.smartcampus.email;

import com.smartcampus.config.BrevoProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.MediaType;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Envoi effectif hors du thread de la requête : par l'API transactionnelle Brevo si BREVO_API_KEY est définie,
 * sinon par le relais SMTP Brevo si BREVO_SMTP_HOST est défini, sinon simple journalisation (SKIPPED).
 */
@Slf4j
@Component
public class BrevoEmailSender {

    private final BrevoProperties properties;
    private final EmailLogRepository emailLogRepository;
    private final RestClient restClient;
    private final JavaMailSender mailSender;

    public BrevoEmailSender(BrevoProperties properties, EmailLogRepository emailLogRepository,
                            ClientHttpRequestFactory outboundRequestFactory,
                            ObjectProvider<JavaMailSender> mailSender) {
        this.properties = properties;
        this.emailLogRepository = emailLogRepository;
        this.mailSender = mailSender.getIfAvailable();
        this.restClient = RestClient.builder()
                .baseUrl(properties.apiUrl())
                .requestFactory(outboundRequestFactory)
                .build();
    }

    @Async("emailExecutor")
    public void send(String to, String toName, EmailTemplate template, String html) {
        EmailLog entry = new EmailLog();
        entry.setRecipient(to);
        entry.setTemplate(template.name());
        entry.setSubject(template.subject());
        if (!properties.enabled() && mailSender == null) {
            log.info("[E-mail non envoyé : ni BREVO_API_KEY ni BREVO_SMTP_HOST] {} -> {}", template, to);
            entry.setStatus(EmailStatus.SKIPPED);
            save(entry);
            return;
        }
        try {
            if (properties.enabled()) {
                sendWithApi(to, toName, template, html);
            } else {
                sendWithSmtp(to, toName, template, html);
            }
            entry.setStatus(EmailStatus.SENT);
        } catch (RuntimeException | MessagingException | UnsupportedEncodingException e) {
            log.warn("Échec d'envoi de l'e-mail {} à {} : {}", template, to, e.getMessage());
            entry.setStatus(EmailStatus.FAILED);
            entry.setError(truncate(e.getMessage()));
        }
        save(entry);
    }

    private void sendWithApi(String to, String toName, EmailTemplate template, String html) {
            Map<String, Object> body = Map.of(
                    "sender", Map.of("email", properties.senderEmail(), "name", properties.senderName()),
                    "to", List.of(Map.of("email", to, "name", toName == null || toName.isBlank() ? to : toName)),
                    "subject", template.subject(),
                    "htmlContent", html,
                    "tags", List.of(template.name()));
            restClient.post()
                    .uri("/smtp/email")
                    .header("api-key", properties.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
    }

    private void sendWithSmtp(String to, String toName, EmailTemplate template, String html)
            throws MessagingException, UnsupportedEncodingException {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
        helper.setFrom(properties.senderEmail(), properties.senderName());
        helper.setTo(toName == null || toName.isBlank()
                ? new InternetAddress(to)
                : new InternetAddress(to, toName, StandardCharsets.UTF_8.name()));
        helper.setSubject(template.subject());
        helper.setText(html, true);
        mailSender.send(message);
    }

    private void save(EmailLog entry) {
        try {
            emailLogRepository.save(entry);
        } catch (RuntimeException e) {
            log.error("Impossible de journaliser l'e-mail {}", entry.getTemplate(), e);
        }
    }

    private static String truncate(String s) {
        if (s == null) {
            return null;
        }
        return s.length() > 2000 ? s.substring(0, 2000) : s;
    }
}
