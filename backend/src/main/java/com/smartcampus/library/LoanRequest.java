package com.smartcampus.library;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

/** Emprunt ; {@code dueAt} par défaut : dans 14 jours. */
public record LoanRequest(@NotNull Long bookId, @NotNull Long userId, @Future Instant dueAt) {
}
