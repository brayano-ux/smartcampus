package com.smartcampus.enrollment;

import java.time.Instant;

public record EnrollmentResponse(
        Long id, Long studentId, String studentName, String matricule, Long academicYearId, String academicYearLabel,
        Long levelId, String levelName, String programName, EnrollmentStatus status, String rejectionReason,
        Instant enrolledAt, Instant validatedAt) {

    public static EnrollmentResponse from(Enrollment e) {
        var s = e.getStudent();
        var l = e.getLevel();
        return new EnrollmentResponse(e.getId(), s.getId(), s.getUser().getFullName(), s.getMatricule(),
                e.getAcademicYear().getId(), e.getAcademicYear().getLabel(), l.getId(), l.getName(),
                l.getProgram().getName(), e.getStatus(), e.getRejectionReason(), e.getEnrolledAt(), e.getValidatedAt());
    }
}
