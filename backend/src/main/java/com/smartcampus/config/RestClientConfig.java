package com.smartcampus.config;

import java.time.Duration;
import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder;
import org.springframework.boot.http.client.ClientHttpRequestFactorySettings;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestFactory;

/** Délais réseau communs aux clients HTTP sortants (Keycloak, Brevo). */
@Configuration
public class RestClientConfig {

    @Bean
    public ClientHttpRequestFactory outboundRequestFactory() {
        return ClientHttpRequestFactoryBuilder.jdk().build(ClientHttpRequestFactorySettings.defaults()
                .withConnectTimeout(Duration.ofSeconds(5))
                .withReadTimeout(Duration.ofSeconds(15)));
    }
}
