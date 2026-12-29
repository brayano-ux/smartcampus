package com.smartcampus.claim;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClaimRequest(Long gradeId, @NotBlank @Size(max = 200) String subject,
                           @NotBlank @Size(max = 5000) String description) {
}
