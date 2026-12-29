package com.smartcampus.absence;

import com.smartcampus.academic.course.CourseAccessService;
import com.smartcampus.common.PageResponse;
import com.smartcampus.common.exception.BadRequestException;
import com.smartcampus.common.exception.ForbiddenException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.notification.NotificationService;
import com.smartcampus.notification.NotificationType;
import com.smartcampus.schedule.ScheduleService;
import com.smartcampus.schedule.ScheduleSlot;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.teacher.Teacher;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AbsenceService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final AbsenceRepository absenceRepository;
    private final StudentRepository studentRepository;
    private final ScheduleService scheduleService;
    private final CourseAccessService courseAccess;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    /** Enregistre l'appel : crée les absences manquantes (les doublons sont ignorés) et notifie les étudiants. */
    @Transactional
    public List<AbsenceResponse> record(AbsenceRequest request) {
        ScheduleSlot slot = scheduleService.require(request.scheduleSlotId());
        courseAccess.assertCanManage(slot.getCourse(), false);
        if (request.absenceDate().getDayOfWeek().getValue() != slot.getDayOfWeek()) {
            throw new BadRequestException("La date du " + request.absenceDate().format(DATE)
                    + " ne correspond pas au jour de la séance");
        }
        List<Long> ids = new ArrayList<>(new LinkedHashSet<>(request.studentIds()));
        Map<Long, Student> students = studentRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Student::getId, Function.identity()));
        if (students.size() != ids.size()) {
            ids.removeAll(students.keySet());
            throw new NotFoundException("Étudiant(s) introuvable(s) : " + ids);
        }
        AppUser me = currentUserService.currentUser();
        List<Absence> created = new ArrayList<>();
        for (Long id : ids) {
            if (absenceRepository.existsByStudentIdAndScheduleSlotIdAndAbsenceDate(id, slot.getId(),
                    request.absenceDate())) {
                continue;
            }
            Absence a = new Absence();
            a.setStudent(students.get(id));
            a.setScheduleSlot(slot);
            a.setAbsenceDate(request.absenceDate());
            a.setRecordedBy(me);
            created.add(absenceRepository.save(a));
        }
        absenceRepository.flush();
        String course = slot.getCourse().getCode() + " - " + slot.getCourse().getTitle();
        notificationService.notifyAll(created.stream().map(a -> a.getStudent().getUser().getId()).toList(),
                NotificationType.ABSENCE, "Absence enregistrée",
                "Une absence a été enregistrée le " + request.absenceDate().format(DATE) + " en " + course + ".",
                "/absences");
        return created.stream().map(AbsenceResponse::from).toList();
    }

    /** Liste filtrée ; un enseignant ne voit que les absences de ses matières. */
    public PageResponse<AbsenceResponse> search(Long studentId, Long courseId, Boolean justified, Pageable pageable) {
        Long teacherId = null;
        if (!currentUserService.hasRole(Role.ADMIN) && !currentUserService.hasRole(Role.SCOLARITE)) {
            teacherId = currentUserService.currentTeacherIfAny().map(Teacher::getId).orElse(-1L);
        }
        return PageResponse.of(absenceRepository.search(studentId, courseId, justified, teacherId, pageable),
                AbsenceResponse::from);
    }

    public List<AbsenceResponse> mine() {
        Student me = currentUserService.currentStudent();
        return absenceRepository.findByStudent(me.getId()).stream().map(AbsenceResponse::from).toList();
    }

    @Transactional
    public AbsenceResponse justify(Long id, String justification) {
        Absence a = require(id);
        a.setJustified(true);
        a.setJustification(justification.trim());
        return AbsenceResponse.from(a);
    }

    /** Suppression : scolarité, ou enseignant auteur de l'absence. */
    @Transactional
    public void delete(Long id) {
        Absence a = require(id);
        if (!currentUserService.hasRole(Role.SCOLARITE)) {
            AppUser me = currentUserService.currentUser();
            if (a.getRecordedBy() == null || !a.getRecordedBy().getId().equals(me.getId())) {
                throw new ForbiddenException("Seul l'auteur de l'absence ou la scolarité peut la supprimer.");
            }
        }
        absenceRepository.delete(a);
    }

    private Absence require(Long id) {
        return absenceRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Absence", id));
    }
}
