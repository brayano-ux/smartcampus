package com.smartcampus.enrollment;

import com.smartcampus.academic.academicyear.AcademicYear;
import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.level.LevelService;
import com.smartcampus.common.PageResponse;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.email.EmailService;
import com.smartcampus.notification.NotificationService;
import com.smartcampus.notification.NotificationType;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.student.StudentService;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final StudentService studentService;
    private final LevelService levelService;
    private final AcademicYearService academicYearService;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final EmailService emailService;

    public PageResponse<EnrollmentResponse> search(EnrollmentStatus status, Long yearId, Long levelId,
                                                   Pageable pageable) {
        return PageResponse.of(enrollmentRepository.search(status, yearId, levelId, pageable),
                EnrollmentResponse::from);
    }

    public EnrollmentResponse get(Long id) {
        return EnrollmentResponse.from(require(id));
    }

    public Enrollment require(Long id) {
        return enrollmentRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Inscription", id));
    }

    public List<EnrollmentResponse> mine() {
        Student me = currentUserService.currentStudent();
        return enrollmentRepository.findByStudent(me.getId()).stream().map(EnrollmentResponse::from).toList();
    }

    /** Inscription de l'étudiant pour l'année courante (validée ou en attente), si elle existe. */
    public Optional<Enrollment> currentEnrollment(Long studentId) {
        return academicYearService.findCurrent()
                .flatMap(y -> enrollmentRepository.findByStudentAndYear(studentId, y.getId()));
    }

    /** Réinscription (ou inscription manuelle) par la scolarité. */
    @Transactional
    public EnrollmentResponse create(EnrollmentRequest request) {
        Student student = studentService.require(request.studentId());
        if (enrollmentRepository.existsByStudentIdAndAcademicYearId(student.getId(), request.academicYearId())) {
            throw new ConflictException("Inscription existante",
                    "L'étudiant possède déjà une inscription pour cette année académique");
        }
        Enrollment e = new Enrollment();
        e.setStudent(student);
        e.setLevel(levelService.require(request.levelId()));
        e.setAcademicYear(academicYearService.require(request.academicYearId()));
        e.setStatus(EnrollmentStatus.PENDING);
        enrollmentRepository.saveAndFlush(e);
        return EnrollmentResponse.from(e);
    }

    /** Valide l'inscription, attribue le matricule si absent, notifie l'étudiant (in-app + e-mail). */
    @Transactional
    public EnrollmentResponse validate(Long id) {
        Enrollment e = require(id);
        if (e.getStatus() == EnrollmentStatus.VALIDATED) {
            throw new ConflictException("Inscription déjà validée");
        }
        Student student = e.getStudent();
        if (student.getMatricule() == null) {
            AcademicYear year = e.getAcademicYear();
            int startYear = year.getStartDate().getYear();
            String max = studentRepository.findMaxMatriculeLike(MatriculeGenerator.likePattern(startYear));
            student.setMatricule(MatriculeGenerator.next(startYear, max));
        }
        e.setStatus(EnrollmentStatus.VALIDATED);
        e.setRejectionReason(null);
        e.setValidatedAt(Instant.now());
        e.setValidatedBy(currentUserService.currentUser());
        enrollmentRepository.flush();

        var user = student.getUser();
        notificationService.notify(user.getId(), NotificationType.ENROLLMENT, "Inscription validée",
                "Votre inscription en " + e.getLevel().getDisplayName() + " (" + e.getAcademicYear().getLabel()
                        + ") est validée. Matricule : " + student.getMatricule(), "/enrollments");
        emailService.sendEnrollmentValidated(user.getEmail(), user.getFirstName(), student.getMatricule(),
                e.getLevel().getDisplayName(), e.getAcademicYear().getLabel());
        return EnrollmentResponse.from(e);
    }

    @Transactional
    public EnrollmentResponse reject(Long id, String reason) {
        Enrollment e = require(id);
        if (e.getStatus() == EnrollmentStatus.VALIDATED) {
            throw new ConflictException("Une inscription validée ne peut pas être rejetée");
        }
        e.setStatus(EnrollmentStatus.REJECTED);
        e.setRejectionReason(reason.trim());
        e.setValidatedAt(null);
        e.setValidatedBy(currentUserService.currentUser());
        notificationService.notify(e.getStudent().getUser().getId(), NotificationType.ENROLLMENT,
                "Inscription rejetée", "Votre demande d'inscription a été rejetée. Motif : " + reason.trim(),
                "/enrollments");
        return EnrollmentResponse.from(e);
    }
}
