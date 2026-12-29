package com.smartcampus.academic.program;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProgramRequest(
        @NotBlank @Size(max = 20) String code,
        @NotBlank @Size(max = 150) String name,
        @NotNull DegreeType degreeType,
        @NotNull @Min(1) @Max(8) Integer durationYears,
        @NotNull Long departmentId) {
}
