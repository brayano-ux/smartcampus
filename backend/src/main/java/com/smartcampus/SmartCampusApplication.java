package com.smartcampus;

import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class SmartCampusApplication {

    static {
        // Fuseau unique pour la JVM : les instants (TIMESTAMPTZ) sont stockés en UTC
        // et les heures locales (TIME de l'emploi du temps) ne subissent aucun décalage.
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    }

    public static void main(String[] args) {
        SpringApplication.run(SmartCampusApplication.class, args);
    }
}
