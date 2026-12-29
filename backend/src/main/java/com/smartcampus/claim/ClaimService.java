package com.smartcampus.claim;

import com.smartcampus.academic.course.CourseAccessService;
import com.smartcampus.common.exception.ForbiddenException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.grading.Grade;
import com.smartcampus.grading.GradeRepository;
import com.smartcampus.notification.NotificationService;
import com.smartcampus.notification.NotificationType;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.teacher.Teacher;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClaimService {

    private final ClaimRepository claimRepository;
    private final GradeRepository gradeRepository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    @Transactional
    public ClaimResponse create(ClaimRequest request) {
        Student me = currentUserService.currentStudent();
        Claim c = new Claim();
        c.setStudent(me);
        if (request.gradeId() != null) {
            Grade grade = gradeRepository.findDetailedById(request.gradeId())
                    .filter(g -> g.getStudent().getId().equals(me.getId()))
                    .orElseThrow(() -> NotFoundException.of("Note", request.gradeId()));
            c.setGrade(grade);
        }
        c.setSubject(request.subject().trim());
        c.setDescription(request.description().trim());
        claimRepository.saveAndFlush(c);
        return ClaimResponse.from(claimRepository.findDetailedById(c.getId()).orElseThrow());
    }

    /** Scolarité / admin : toutes ; enseignant : réclamations portant sur ses matières. */
    public List<ClaimResponse> search(ClaimStatus status) {
        Long teacherId = null;
        if (!currentUserService.hasRole(Role.ADMIN) && !currentUserService.hasRole(Role.SCOLARITE)) {
            teacherId = currentUserService.currentTeacherIfAny().map(Teacher::getId).orElse(-1L);
        }
        return claimRepository.search(status, teacherId).stream().map(ClaimResponse::from).toList();
    }

    public List<ClaimResponse> mine() {
        Student me = currentUserService.currentStudent();
        return claimRepository.findByStudent(me.getId()).stream().map(ClaimResponse::from).toList();
    }

    @Transactional
    public ClaimResponse update(Long id, ClaimUpdateRequest request) {
        Claim c = claimRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Réclamation", id));
        AppUser me = currentUserService.currentUser();
        if (!currentUserService.hasRole(Role.ADMIN) && !currentUserService.hasRole(Role.SCOLARITE)) {
            boolean ownCourse = c.getGrade() != null
                    && CourseAccessService.isTeacherOf(c.getGrade().getEvaluation().getCourse(), me);
            if (!ownCourse) {
                throw new ForbiddenException("Cette réclamation ne concerne pas l'une de vos matières.");
            }
        }
        boolean changed = c.getStatus() != request.status() || !Objects.equals(c.getResponse(), request.response());
        c.setStatus(request.status());
        c.setResponse(request.response() == null || request.response().isBlank() ? null : request.response().trim());
        c.setHandledBy(me);
        claimRepository.flush();
        if (changed) {
            notificationService.notify(c.getStudent().getUser().getId(), NotificationType.CLAIM,
                    "Réponse à votre réclamation",
                    "Votre réclamation « " + c.getSubject() + " » est maintenant : " + statusLabel(c.getStatus()) + ".",
                    "/claims");
        }
        return ClaimResponse.from(c);
    }

    static String statusLabel(ClaimStatus status) {
        return switch (status) {
            case OPEN -> "ouverte";
            case IN_PROGRESS -> "en cours de traitement";
            case ACCEPTED -> "acceptée";
            case REJECTED -> "rejetée";
        };
    }
}
