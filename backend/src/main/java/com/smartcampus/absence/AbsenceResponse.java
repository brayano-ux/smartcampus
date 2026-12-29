package com.smartcampus.absence;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalDate;
import java.time.LocalTime;

public record AbsenceResponse(Long id, Long studentId, String studentName, String matricule, Long scheduleSlotId,
                              String courseCode, String courseTitle, LocalDate absenceDate,
                              @JsonFormat(pattern = "HH:mm") LocalTime startTime,
                              @JsonFormat(pattern = "HH:mm") LocalTime endTime,
                              boolean justified, String justification) {

    public static AbsenceResponse from(Absence a) {
        var s = a.getStudent();
        var slot = a.getScheduleSlot();
        var c = slot.getCourse();
        return new AbsenceResponse(a.getId(), s.getId(), s.getUser().getFullName(), s.getMatricule(), slot.getId(),
                c.getCode(), c.getTitle(), a.getAbsenceDate(), slot.getStartTime(), slot.getEndTime(),
                a.isJustified(), a.getJustification());
    }
}
