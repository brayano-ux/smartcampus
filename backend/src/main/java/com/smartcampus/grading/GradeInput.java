package com.smartcampus.grading;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Saisie d'une note ; {@code value} nul supprime la note existante. */
public record GradeInput(
        @NotNull Long studentId,
        @DecimalMin("0") @DecimalMax("20") BigDecimal value,
        @Size(max = 255) String comment) {
}
