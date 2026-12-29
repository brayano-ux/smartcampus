package com.smartcampus.claim;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ClaimUpdateRequest(@NotNull ClaimStatus status, @Size(max = 5000) String response) {
}
