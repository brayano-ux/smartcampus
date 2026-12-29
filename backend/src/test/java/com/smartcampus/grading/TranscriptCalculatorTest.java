package com.smartcampus.grading;

import static org.assertj.core.api.Assertions.assertThat;

import com.smartcampus.grading.TranscriptCalculator.CourseResult;
import com.smartcampus.grading.TranscriptCalculator.GradeEntry;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TranscriptCalculatorTest {

    private static GradeEntry entry(EvaluationType type, int weight, String value) {
        return new GradeEntry(type, BigDecimal.valueOf(weight), value == null ? null : new BigDecimal(value));
    }

    @Test
    @DisplayName("moyenne matière = Σ(note × poids) / Σ(poids)")
    void weightedCourseAverage() {
        BigDecimal avg = TranscriptCalculator.courseAverage(List.of(
                entry(EvaluationType.CC, 30, "14.5"),
                entry(EvaluationType.EXAM, 70, "12")));
        assertThat(avg).isEqualByComparingTo("12.75");
    }

    @Test
    @DisplayName("les évaluations non notées sont ignorées ; aucune note → null")
    void ungradedEvaluationsIgnored() {
        assertThat(TranscriptCalculator.courseAverage(List.of(
                entry(EvaluationType.CC, 40, "9.5"),
                entry(EvaluationType.EXAM, 60, null)))).isEqualByComparingTo("9.50");
        assertThat(TranscriptCalculator.courseAverage(List.of(entry(EvaluationType.CC, 40, null)))).isNull();
        assertThat(TranscriptCalculator.courseAverage(List.of())).isNull();
    }

    @Test
    @DisplayName("le rattrapage remplace l'examen s'il est supérieur")
    void retakeReplacesExamWhenHigher() {
        BigDecimal avg = TranscriptCalculator.courseAverage(List.of(
                entry(EvaluationType.CC, 30, "8"),
                entry(EvaluationType.EXAM, 70, "6"),
                entry(EvaluationType.RATTRAPAGE, 70, "12")));
        // 8×30 + 12×70 = 1080 / 100
        assertThat(avg).isEqualByComparingTo("10.80");
    }

    @Test
    @DisplayName("le rattrapage est ignoré s'il est inférieur à l'examen")
    void retakeIgnoredWhenLower() {
        BigDecimal avg = TranscriptCalculator.courseAverage(List.of(
                entry(EvaluationType.CC, 30, "8"),
                entry(EvaluationType.EXAM, 70, "11"),
                entry(EvaluationType.RATTRAPAGE, 70, "9")));
        assertThat(avg).isEqualByComparingTo("10.10");
    }

    @Test
    @DisplayName("sans examen noté, le rattrapage compte comme l'examen")
    void retakeWithoutExam() {
        BigDecimal avg = TranscriptCalculator.courseAverage(List.of(
                entry(EvaluationType.CC, 40, "10"),
                entry(EvaluationType.RATTRAPAGE, 60, "15")));
        assertThat(avg).isEqualByComparingTo("13.00");
    }

    @Test
    @DisplayName("moyenne générale pondérée par les coefficients, crédits acquis si moyenne ≥ 10")
    void generalAverageAndCredits() {
        List<CourseResult> courses = List.of(
                new CourseResult(new BigDecimal("12.75"), new BigDecimal("3.0"), 6),
                new CourseResult(new BigDecimal("9.50"), new BigDecimal("2.5"), 5),
                new CourseResult(null, new BigDecimal("2.0"), 4));
        assertThat(TranscriptCalculator.generalAverage(courses)).isEqualByComparingTo("11.27");
        assertThat(TranscriptCalculator.creditsEarned(courses)).isEqualTo(6);
        assertThat(TranscriptCalculator.isValidated(new BigDecimal("10.00"))).isTrue();
        assertThat(TranscriptCalculator.isValidated(new BigDecimal("9.99"))).isFalse();
        assertThat(TranscriptCalculator.isValidated(null)).isFalse();
        assertThat(TranscriptCalculator.generalAverage(List.of())).isNull();
    }
}
