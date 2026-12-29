package com.smartcampus.academic.course;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CourseRequest(
        @NotBlank @Size(max = 20) String code,
        @NotBlank @Size(max = 150) String title,
        @NotNull @Min(1) @Max(60) Integer credits,
        @NotNull @DecimalMin(value = "0.01") @DecimalMax("99.99") BigDecimal coefficient,
        @Min(0) @Max(1000) Integer hours,
        @NotNull @Min(1) @Max(2) Integer semester,
        @NotNull Long levelId,
        Long teacherId) {
}
