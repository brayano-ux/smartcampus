package com.smartcampus.grading;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.Optional;

/**
 * Calculs du relevé de notes (règles métier §3) :
 * <ul>
 *   <li>moyenne matière = Σ(note × poids) / Σ(poids) des évaluations notées ;</li>
 *   <li>la note de rattrapage remplace la note d'examen si elle est supérieure
 *       (sans examen noté, le rattrapage compte comme l'examen) ;</li>
 *   <li>moyenne générale = Σ(moyenne × coefficient) / Σ(coefficients) des matières ayant une moyenne ;</li>
 *   <li>matière validée si moyenne ≥ 10/20 : ses crédits sont acquis.</li>
 * </ul>
 */
public final class TranscriptCalculator {

    public static final BigDecimal PASS_MARK = BigDecimal.TEN;
    private static final int SCALE = 2;

    private TranscriptCalculator() {
    }

    /** Une évaluation de la matière et la note de l'étudiant ({@code value} nul si non noté). */
    public record GradeEntry(EvaluationType type, BigDecimal weight, BigDecimal value) {
    }

    /** Moyenne d'une matière et son coefficient. */
    public record CourseResult(BigDecimal average, BigDecimal coefficient, int credits) {
    }

    /** @return la moyenne sur 20 arrondie à 2 décimales, ou {@code null} si aucune note. */
    public static BigDecimal courseAverage(Collection<GradeEntry> entries) {
        Optional<GradeEntry> bestRetake = entries.stream()
                .filter(e -> e.type() == EvaluationType.RATTRAPAGE && e.value() != null)
                .max((a, b) -> a.value().compareTo(b.value()));
        boolean hasGradedExam = entries.stream()
                .anyMatch(e -> e.type() == EvaluationType.EXAM && e.value() != null);

        BigDecimal weighted = BigDecimal.ZERO;
        BigDecimal weights = BigDecimal.ZERO;
        for (GradeEntry e : entries) {
            if (e.value() == null || e.type() == EvaluationType.RATTRAPAGE) {
                continue;
            }
            BigDecimal value = e.value();
            if (e.type() == EvaluationType.EXAM && bestRetake.isPresent()
                    && bestRetake.get().value().compareTo(value) > 0) {
                value = bestRetake.get().value();
            }
            weighted = weighted.add(value.multiply(e.weight()));
            weights = weights.add(e.weight());
        }
        if (!hasGradedExam && bestRetake.isPresent()) {
            weighted = weighted.add(bestRetake.get().value().multiply(bestRetake.get().weight()));
            weights = weights.add(bestRetake.get().weight());
        }
        if (weights.signum() == 0) {
            return null;
        }
        return weighted.divide(weights, SCALE, RoundingMode.HALF_UP);
    }

    /** @return la moyenne générale pondérée par les coefficients, ou {@code null} si aucune matière notée. */
    public static BigDecimal generalAverage(Collection<CourseResult> courses) {
        BigDecimal weighted = BigDecimal.ZERO;
        BigDecimal coefficients = BigDecimal.ZERO;
        for (CourseResult c : courses) {
            if (c.average() == null) {
                continue;
            }
            weighted = weighted.add(c.average().multiply(c.coefficient()));
            coefficients = coefficients.add(c.coefficient());
        }
        if (coefficients.signum() == 0) {
            return null;
        }
        return weighted.divide(coefficients, SCALE, RoundingMode.HALF_UP);
    }

    public static boolean isValidated(BigDecimal average) {
        return average != null && average.compareTo(PASS_MARK) >= 0;
    }

    public static int creditsEarned(Collection<CourseResult> courses) {
        return courses.stream().filter(c -> isValidated(c.average())).mapToInt(CourseResult::credits).sum();
    }
}
