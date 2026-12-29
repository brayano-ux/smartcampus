package com.smartcampus.common.exception;

import org.springframework.http.HttpStatus;

/** Erreur d'un service externe (Keycloak, Brevo...). */
public class ExternalServiceException extends ApiException {

    public ExternalServiceException(String detail) {
        super(HttpStatus.BAD_GATEWAY, "Service externe indisponible", detail);
    }
}
