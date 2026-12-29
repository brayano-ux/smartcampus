package com.smartcampus.common.exception;

import org.springframework.http.HttpStatus;

public class NotFoundException extends ApiException {

    public NotFoundException(String detail) {
        super(HttpStatus.NOT_FOUND, "Ressource introuvable", detail);
    }

    public static NotFoundException of(String resource, Object id) {
        return new NotFoundException(resource + " introuvable (id=" + id + ")");
    }
}
