package com.smartcampus.library;

import java.time.Instant;

public record LoanResponse(Long id, Long bookId, String bookTitle, Long userId, String userName, Instant borrowedAt,
                           Instant dueAt, Instant returnedAt, boolean overdue) {

    public static LoanResponse from(Loan l, Instant now) {
        return new LoanResponse(l.getId(), l.getBook().getId(), l.getBook().getTitle(), l.getUser().getId(),
                l.getUser().getFullName(), l.getBorrowedAt(), l.getDueAt(), l.getReturnedAt(),
                l.getReturnedAt() == null && l.getDueAt().isBefore(now));
    }
}
