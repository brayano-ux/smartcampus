package com.smartcampus.common.exception;

import org.springframework.http.HttpStatus;

/** Exception métier portant son statut HTTP et un titre lisible (RFC 7807). */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    public ApiException(HttpStatus status, String title, String detail) {
        super(detail);
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}
