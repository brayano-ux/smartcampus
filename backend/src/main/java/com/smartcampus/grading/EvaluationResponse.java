package com.smartcampus.grading;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EvaluationResponse(Long id, Long courseId, String courseCode, String courseTitle, Long academicYearId,
                                 String academicYearLabel, String title, EvaluationType type, BigDecimal weight,
                                 LocalDate evalDate, boolean published) {

    public static EvaluationResponse from(Evaluation e) {
        return new EvaluationResponse(e.getId(), e.getCourse().getId(), e.getCourse().getCode(),
                e.getCourse().getTitle(), e.getAcademicYear().getId(), e.getAcademicYear().getLabel(), e.getTitle(),
                e.getType(), e.getWeight(), e.getEvalDate(), e.isPublished());
    }
}
