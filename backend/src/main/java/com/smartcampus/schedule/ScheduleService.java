package com.smartcampus.schedule;

import com.smartcampus.academic.academicyear.AcademicYear;
import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.course.Course;
import com.smartcampus.academic.course.CourseService;
import com.smartcampus.academic.room.RoomService;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.enrollment.EnrollmentService;
import com.smartcampus.enrollment.EnrollmentStatus;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.user.Role;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ScheduleService {

    private final ScheduleSlotRepository slotRepository;
    private final AcademicYearService academicYearService;
    private final CourseService courseService;
    private final RoomService roomService;
    private final EnrollmentService enrollmentService;
    private final CurrentUserService currentUserService;

    public List<ScheduleSlotResponse> search(Long levelId, Long teacherId, Long roomId, Long academicYearId) {
        Long yearId = academicYearId != null ? academicYearId
                : academicYearService.findCurrent().map(AcademicYear::getId).orElse(null);
        if (yearId == null) {
            return List.of();
        }
        return slotRepository.search(yearId, levelId, teacherId, roomId).stream()
                .map(ScheduleSlotResponse::from).toList();
    }

    /** Emploi du temps de l'utilisateur : son niveau (étudiant) ou ses cours (enseignant). */
    public List<ScheduleSlotResponse> mine() {
        if (currentUserService.hasRole(Role.ENSEIGNANT)) {
            return currentUserService.currentTeacherIfAny()
                    .map(t -> search(null, t.getId(), null, null)).orElse(List.of());
        }
        var student = currentUserService.currentStudent();
        return enrollmentService.currentEnrollment(student.getId())
                .filter(e -> e.getStatus() != EnrollmentStatus.REJECTED)
                .map(e -> search(e.getLevel().getId(), null, null, null))
                .orElse(List.of());
    }

    public ScheduleSlotResponse get(Long id) {
        return ScheduleSlotResponse.from(require(id));
    }

    public ScheduleSlot require(Long id) {
        return slotRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Créneau", id));
    }

    @Transactional
    public ScheduleSlotResponse create(ScheduleSlotRequest request) {
        ScheduleSlot slot = new ScheduleSlot();
        apply(slot, request);
        checkConflicts(slot);
        slotRepository.saveAndFlush(slot);
        return ScheduleSlotResponse.from(slot);
    }

    @Transactional
    public ScheduleSlotResponse update(Long id, ScheduleSlotRequest request) {
        ScheduleSlot slot = require(id);
        apply(slot, request);
        checkConflicts(slot);
        slotRepository.flush();
        return ScheduleSlotResponse.from(slot);
    }

    @Transactional
    public void delete(Long id) {
        slotRepository.delete(require(id));
        slotRepository.flush();
    }

    /** Prochains créneaux de la semaine à partir de {@code now} (rotation hebdomadaire). */
    public static List<ScheduleSlotResponse> upcoming(List<ScheduleSlotResponse> slots, LocalDateTime now, int limit) {
        int today = now.getDayOfWeek().getValue();
        Comparator<ScheduleSlotResponse> order = Comparator
                .comparingInt((ScheduleSlotResponse s) -> {
                    int delta = (s.dayOfWeek() - today + 7) % 7;
                    if (delta == 0 && !s.endTime().isAfter(now.toLocalTime())) {
                        delta = 7;
                    }
                    return delta;
                })
                .thenComparing(ScheduleSlotResponse::startTime);
        return slots.stream().sorted(order).limit(limit).toList();
    }

    private void apply(ScheduleSlot slot, ScheduleSlotRequest r) {
        slot.setCourse(courseService.require(r.courseId()));
        slot.setRoom(roomService.require(r.roomId()));
        slot.setAcademicYear(academicYearService.resolve(r.academicYearId()));
        slot.setDayOfWeek(r.dayOfWeek().shortValue());
        slot.setStartTime(r.startTime());
        slot.setEndTime(r.endTime());
        slot.setSessionType(r.sessionType() != null ? r.sessionType() : SessionType.CM);
    }

    private void checkConflicts(ScheduleSlot slot) {
        List<ScheduleConflictChecker.Slot> sameDay = slotRepository
                .findByYearAndDay(slot.getAcademicYear().getId(), slot.getDayOfWeek()).stream()
                .map(ScheduleService::toCheck).toList();
        ScheduleConflictChecker.findConflict(toCheck(slot), sameDay).ifPresent(message -> {
            throw new ConflictException("Conflit d'emploi du temps", message);
        });
    }

    private static ScheduleConflictChecker.Slot toCheck(ScheduleSlot s) {
        Course c = s.getCourse();
        var t = c.getTeacher();
        return new ScheduleConflictChecker.Slot(s.getId(), s.getDayOfWeek(), s.getStartTime(), s.getEndTime(),
                s.getRoom().getId(), s.getRoom().getCode(),
                t != null ? t.getId() : null, t != null ? t.getUser().getFullName() : null);
    }
}
