package com.smartcampus.document;

import java.time.Instant;

public record DocumentRequestResponse(Long id, Long studentId, String studentName, String matricule,
                                      DocumentType type, DocumentStatus status, String comment, Instant requestedAt,
                                      Instant processedAt, String processedByName) {

    public static DocumentRequestResponse from(DocumentRequest d) {
        var s = d.getStudent();
        return new DocumentRequestResponse(d.getId(), s.getId(), s.getUser().getFullName(), s.getMatricule(),
                d.getType(), d.getStatus(), d.getComment(), d.getRequestedAt(), d.getProcessedAt(),
                d.getProcessedBy() != null ? d.getProcessedBy().getFullName() : null);
    }
}
