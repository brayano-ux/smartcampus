package com.smartcampus.enrollment;

import jakarta.validation.constraints.NotNull;

public record EnrollmentRequest(@NotNull Long studentId, @NotNull Long levelId, @NotNull Long academicYearId) {
}
