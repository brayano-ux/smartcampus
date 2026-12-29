package com.smartcampus.academic.academicyear;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;

public record AcademicYearRequest(
        @NotBlank @Pattern(regexp = "^\\d{4}-\\d{4}$", message = "format attendu : 2026-2027") String label,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        Boolean current) {

    @AssertTrue(message = "la date de fin doit être postérieure à la date de début")
    public boolean isPeriodValid() {
        return startDate == null || endDate == null || endDate.isAfter(startDate);
    }
}
