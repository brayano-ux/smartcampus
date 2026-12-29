package com.smartcampus.schedule;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalTime;

public record ScheduleSlotResponse(
        Long id, Long courseId, String courseCode, String courseTitle, Long roomId, String roomCode,
        String teacherName, String levelName, Integer dayOfWeek,
        @JsonFormat(pattern = "HH:mm") LocalTime startTime,
        @JsonFormat(pattern = "HH:mm") LocalTime endTime,
        SessionType sessionType) {

    public static ScheduleSlotResponse from(ScheduleSlot s) {
        var c = s.getCourse();
        var t = c.getTeacher();
        return new ScheduleSlotResponse(s.getId(), c.getId(), c.getCode(), c.getTitle(), s.getRoom().getId(),
                s.getRoom().getCode(), t != null ? t.getUser().getFullName() : null, c.getLevel().getName(),
                s.getDayOfWeek().intValue(), s.getStartTime(), s.getEndTime(), s.getSessionType());
    }
}
