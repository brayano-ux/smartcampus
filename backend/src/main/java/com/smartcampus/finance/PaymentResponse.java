package com.smartcampus.finance;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentResponse(Long id, Long enrollmentId, Long studentId, String studentName, String matricule,
                              BigDecimal amount, PaymentMethod method, String reference, Instant paidAt,
                              String recordedByName) {

    public static PaymentResponse from(Payment p) {
        var s = p.getEnrollment().getStudent();
        return new PaymentResponse(p.getId(), p.getEnrollment().getId(), s.getId(), s.getUser().getFullName(),
                s.getMatricule(), p.getAmount(), p.getMethod(), p.getReference(), p.getPaidAt(),
                p.getRecordedBy() != null ? p.getRecordedBy().getFullName() : null);
    }
}
