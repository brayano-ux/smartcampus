package com.smartcampus.schedule;

import static org.assertj.core.api.Assertions.assertThat;

import com.smartcampus.schedule.ScheduleConflictChecker.Slot;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class ScheduleConflictCheckerTest {

    private static Slot slot(Long id, int day, String start, String end, long roomId, Long teacherId) {
        return new Slot(id, day, LocalTime.parse(start), LocalTime.parse(end), roomId, "R" + roomId,
                teacherId, teacherId == null ? null : "Prof " + teacherId);
    }

    private final List<Slot> existing = List.of(slot(1L, 1, "08:00", "10:00", 1, 10L));

    @Test
    void sameRoomOverlappingIsConflict() {
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 1, "09:00", "11:00", 1, 20L), existing))
                .hasValueSatisfying(msg -> assertThat(msg)
                        .isEqualTo("La salle R1 est déjà occupée le lundi de 08:00 à 10:00"));
    }

    @Test
    void sameTeacherOverlappingIsConflict() {
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 1, "07:00", "08:30", 2, 10L), existing))
                .hasValueSatisfying(msg -> assertThat(msg).startsWith("L'enseignant Prof 10"));
    }

    @Test
    void adjacentSlotsDoNotConflict() {
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 1, "10:00", "12:00", 1, 10L), existing)).isEmpty();
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 1, "06:00", "08:00", 1, 10L), existing)).isEmpty();
    }

    @Test
    void otherDayOrOtherRoomAndTeacherDoNotConflict() {
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 2, "08:00", "10:00", 1, 10L), existing)).isEmpty();
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 1, "08:00", "10:00", 2, 20L), existing)).isEmpty();
        assertThat(ScheduleConflictChecker.findConflict(slot(null, 1, "08:00", "10:00", 2, null), existing)).isEmpty();
    }

    @Test
    void updatingASlotIgnoresItself() {
        assertThat(ScheduleConflictChecker.findConflict(slot(1L, 1, "08:30", "10:30", 1, 10L), existing)).isEmpty();
    }

    @Test
    void upcomingSlotsRotateOverTheWeek() {
        ScheduleSlotResponse monday = response(1L, 1, "08:00", "10:00");
        ScheduleSlotResponse wednesday = response(2L, 3, "10:15", "12:15");
        ScheduleSlotResponse friday = response(3L, 5, "08:00", "10:00");
        // mercredi 11:00 : le cours de mercredi est en cours, puis vendredi, puis lundi prochain
        LocalDateTime now = LocalDateTime.of(2026, 10, 7, 11, 0);
        assertThat(ScheduleService.upcoming(List.of(monday, wednesday, friday), now, 5))
                .extracting(ScheduleSlotResponse::id).containsExactly(2L, 3L, 1L);
    }

    private static ScheduleSlotResponse response(Long id, int day, String start, String end) {
        return new ScheduleSlotResponse(id, 1L, "GL101", "Algo", 1L, "AMPHI-A", "Emma Ngono", "Licence 1", day,
                LocalTime.parse(start), LocalTime.parse(end), SessionType.CM);
    }
}
