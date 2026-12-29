package com.smartcampus.academic.academicyear;

import java.time.LocalDate;

public record AcademicYearResponse(Long id, String label, LocalDate startDate, LocalDate endDate, boolean current) {

    public static AcademicYearResponse from(AcademicYear a) {
        return new AcademicYearResponse(a.getId(), a.getLabel(), a.getStartDate(), a.getEndDate(), a.isCurrent());
    }
}
