package com.smartcampus.absence;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record JustifyAbsenceRequest(@NotBlank @Size(max = 255) String justification) {
}
