package com.smartcampus.absence;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import java.time.LocalDate;
import java.util.List;

/** Appel d'une séance : liste des étudiants absents. */
public record AbsenceRequest(
        @NotNull Long scheduleSlotId,
        @NotNull @PastOrPresent LocalDate absenceDate,
        @NotEmpty List<@NotNull Long> studentIds) {
}
