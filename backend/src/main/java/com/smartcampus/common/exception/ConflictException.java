package com.smartcampus.common.exception;

import org.springframework.http.HttpStatus;

public class ConflictException extends ApiException {

    public ConflictException(String detail) {
        super(HttpStatus.CONFLICT, "Conflit", detail);
    }

    public ConflictException(String title, String detail) {
        super(HttpStatus.CONFLICT, title, detail);
    }
}
