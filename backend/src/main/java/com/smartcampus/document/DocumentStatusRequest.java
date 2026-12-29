package com.smartcampus.document;

import jakarta.validation.constraints.NotNull;

public record DocumentStatusRequest(@NotNull DocumentStatus status) {
}
