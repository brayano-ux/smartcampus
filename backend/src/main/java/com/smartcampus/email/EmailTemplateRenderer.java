package com.smartcampus.email;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/** Remplace les {@code {{cle}}} d'un modèle HTML par des valeurs échappées. */
@Component
public class EmailTemplateRenderer {

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\{\\s*([a-zA-Z0-9_]+)\\s*}}");

    private final Map<EmailTemplate, String> cache = new ConcurrentHashMap<>();

    public String render(EmailTemplate template, Map<String, String> variables) {
        String source = cache.computeIfAbsent(template, EmailTemplateRenderer::load);
        return substitute(source, variables);
    }

    static String substitute(String source, Map<String, String> variables) {
        Matcher m = PLACEHOLDER.matcher(source);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            String value = variables.getOrDefault(m.group(1), "");
            m.appendReplacement(out, Matcher.quoteReplacement(HtmlUtils.htmlEscape(value == null ? "" : value)));
        }
        m.appendTail(out);
        return out.toString();
    }

    private static String load(EmailTemplate template) {
        try (InputStream in = new ClassPathResource("templates/email/" + template.file()).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Modèle d'e-mail introuvable : " + template.file(), e);
        }
    }
}
