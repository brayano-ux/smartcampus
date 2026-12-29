package com.smartcampus.enrollment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectEnrollmentRequest(@NotBlank @Size(max = 255) String reason) {
}
