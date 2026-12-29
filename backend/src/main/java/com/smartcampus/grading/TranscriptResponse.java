package com.smartcampus.grading;

import com.smartcampus.grading.TranscriptResponse.CourseLine;
import java.math.BigDecimal;
import java.util.List;

public record TranscriptResponse(Long studentId, String studentName, String matricule, String academicYearLabel,
                                 String levelName, List<CourseLine> courses, BigDecimal generalAverage,
                                 int creditsEarned, int creditsTotal) {

    public record CourseLine(Long courseId, String code, String title, Integer semester, Integer credits,
                             BigDecimal coefficient, List<GradeLine> grades, BigDecimal average, boolean validated) {
    }

    public record GradeLine(String evaluationTitle, EvaluationType type, BigDecimal weight, BigDecimal value) {
    }
}
