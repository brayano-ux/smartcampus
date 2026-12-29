package com.smartcampus.grading;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record EvaluationRequest(
        @NotNull Long courseId,
        @NotBlank @Size(max = 120) String title,
        @NotNull EvaluationType type,
        @NotNull @DecimalMin(value = "0", inclusive = false) @DecimalMax("999.99") BigDecimal weight,
        LocalDate evalDate) {
}
