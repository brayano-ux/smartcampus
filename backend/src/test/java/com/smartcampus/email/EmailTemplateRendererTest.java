package com.smartcampus.email;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class EmailTemplateRendererTest {

    @Test
    void substitutesAndEscapesPlaceholders() {
        String html = EmailTemplateRenderer.substitute("<p>Bonjour {{firstName}}, {{ unknown }}!</p>",
                Map.of("firstName", "<script>Eric</script>"));
        assertThat(html).isEqualTo("<p>Bonjour &lt;script&gt;Eric&lt;/script&gt;, !</p>");
    }

    @Test
    void allTemplatesRender() {
        EmailTemplateRenderer renderer = new EmailTemplateRenderer();
        for (EmailTemplate t : EmailTemplate.values()) {
            String html = renderer.render(t, Map.of("firstName", "Eric", "frontendUrl", "http://localhost:4200"));
            assertThat(html).contains("Eric").contains("SmartCampus").doesNotContain("{{");
        }
    }
}
