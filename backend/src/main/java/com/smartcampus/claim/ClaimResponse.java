package com.smartcampus.claim;

import java.math.BigDecimal;
import java.time.Instant;

public record ClaimResponse(Long id, Long studentId, String studentName, String matricule, Long gradeId,
                            String courseCode, String courseTitle, String evaluationTitle, BigDecimal gradeValue,
                            String subject, String description, ClaimStatus status, String response,
                            String handledByName, Instant createdAt, Instant updatedAt) {

    public static ClaimResponse from(Claim c) {
        var s = c.getStudent();
        var g = c.getGrade();
        var ev = g != null ? g.getEvaluation() : null;
        return new ClaimResponse(c.getId(), s.getId(), s.getUser().getFullName(), s.getMatricule(),
                g != null ? g.getId() : null,
                ev != null ? ev.getCourse().getCode() : null, ev != null ? ev.getCourse().getTitle() : null,
                ev != null ? ev.getTitle() : null, g != null ? g.getValue() : null,
                c.getSubject(), c.getDescription(), c.getStatus(), c.getResponse(),
                c.getHandledBy() != null ? c.getHandledBy().getFullName() : null, c.getCreatedAt(), c.getUpdatedAt());
    }
}
