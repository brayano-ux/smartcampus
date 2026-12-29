package com.smartcampus.finance;

import java.math.BigDecimal;

public record FeeResponse(Long id, Long academicYearId, String academicYearLabel, Long levelId, String levelName,
                          String label, BigDecimal amount, String currency) {

    public static FeeResponse from(TuitionFee f) {
        return new FeeResponse(f.getId(), f.getAcademicYear().getId(), f.getAcademicYear().getLabel(),
                f.getLevel().getId(), f.getLevel().getDisplayName(), f.getLabel(), f.getAmount(), f.getCurrency());
    }
}
