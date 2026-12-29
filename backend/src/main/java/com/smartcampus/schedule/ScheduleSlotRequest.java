package com.smartcampus.schedule;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

public record ScheduleSlotRequest(
        @NotNull Long courseId,
        @NotNull Long roomId,
        @NotNull @Min(1) @Max(7) Integer dayOfWeek,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime,
        SessionType sessionType,
        Long academicYearId) {

    @AssertTrue(message = "l'heure de fin doit être postérieure à l'heure de début")
    public boolean isTimeRangeValid() {
        return startTime == null || endTime == null || endTime.isAfter(startTime);
    }
}
