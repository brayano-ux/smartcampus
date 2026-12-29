package com.smartcampus.campuslife.club;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClubRequest(@NotBlank @Size(max = 120) String name, @Size(max = 5000) String description,
                          Long presidentId) {
}
