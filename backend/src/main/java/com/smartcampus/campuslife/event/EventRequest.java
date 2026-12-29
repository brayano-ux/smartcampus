package com.smartcampus.campuslife.event;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record EventRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 5000) String description,
        @Size(max = 150) String location,
        @NotNull Instant startAt,
        @NotNull Instant endAt,
        @Min(1) Integer capacity,
        Long clubId) {

    @AssertTrue(message = "la fin doit être postérieure au début")
    public boolean isPeriodValid() {
        return startAt == null || endAt == null || endAt.isAfter(startAt);
    }
}
