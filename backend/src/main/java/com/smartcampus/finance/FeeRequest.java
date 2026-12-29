package com.smartcampus.finance;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record FeeRequest(
        @NotNull Long academicYearId,
        @NotNull Long levelId,
        @NotBlank @Size(max = 120) String label,
        @NotNull @DecimalMin("0") BigDecimal amount,
        @Pattern(regexp = "^[A-Z]{3}$", message = "code devise ISO sur 3 lettres") String currency) {
}
