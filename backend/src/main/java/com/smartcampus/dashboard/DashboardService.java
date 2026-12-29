package com.smartcampus.dashboard;

import com.smartcampus.absence.AbsenceRepository;
import com.smartcampus.academic.academicyear.AcademicYear;
import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.course.CourseRepository;
import com.smartcampus.announcement.AnnouncementResponse;
import com.smartcampus.announcement.AnnouncementService;
import com.smartcampus.auth.LoginEventRepository;
import com.smartcampus.claim.ClaimRepository;
import com.smartcampus.claim.ClaimStatus;
import com.smartcampus.config.AppProperties;
import com.smartcampus.dashboard.DashboardResponse.Card;
import com.smartcampus.document.DocumentRequestRepository;
import com.smartcampus.document.DocumentStatus;
import com.smartcampus.email.EmailLogRepository;
import com.smartcampus.email.EmailStatus;
import com.smartcampus.enrollment.EnrollmentRepository;
import com.smartcampus.enrollment.EnrollmentStatus;
import com.smartcampus.finance.FinanceService;
import com.smartcampus.grading.EvaluationRepository;
import com.smartcampus.grading.TranscriptService;
import com.smartcampus.schedule.ScheduleService;
import com.smartcampus.schedule.ScheduleSlotResponse;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.teacher.Teacher;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import com.smartcampus.user.UserRepository;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private static final int NEXT_SLOTS = 5;
    private static final int LATEST_ANNOUNCEMENTS = 5;

    private final CurrentUserService currentUserService;
    private final AcademicYearService academicYearService;
    private final AnnouncementService announcementService;
    private final ScheduleService scheduleService;
    private final TranscriptService transcriptService;
    private final FinanceService financeService;
    private final StudentRepository studentRepository;
    private final AbsenceRepository absenceRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final EvaluationRepository evaluationRepository;
    private final DocumentRequestRepository documentRequestRepository;
    private final ClaimRepository claimRepository;
    private final UserRepository userRepository;
    private final LoginEventRepository loginEventRepository;
    private final EmailLogRepository emailLogRepository;
    private final AppProperties appProperties;

    public DashboardResponse forCurrentUser() {
        AppUser me = currentUserService.currentUser();
        List<AnnouncementResponse> announcements = announcementService.latest(me, LATEST_ANNOUNCEMENTS);
        Optional<AcademicYear> year = academicYearService.findCurrent();
        return switch (me.getRole()) {
            case ETUDIANT -> student(me, year, announcements);
            case ENSEIGNANT -> teacher(year, announcements);
            case SCOLARITE -> scolarite(year, announcements);
            case ADMIN -> admin(announcements);
        };
    }

    private DashboardResponse student(AppUser me, Optional<AcademicYear> year, List<AnnouncementResponse> news) {
        List<Card> cards = new ArrayList<>();
        Optional<Student> student = studentRepository.findByUserId(me.getId());
        String average = "—";
        if (student.isPresent() && year.isPresent()) {
            average = transcriptService.publishedGeneralAverage(student.get().getId(), year.get())
                    .map(BigDecimal::toPlainString).orElse("—");
        }
        long absences = student.map(s -> absenceRepository.countByStudentId(s.getId())).orElse(0L);
        long unjustified = student.map(s -> absenceRepository.countByStudentIdAndJustifiedFalse(s.getId())).orElse(0L);
        BigDecimal balance = student.map(s -> financeService.balanceFor(s.getId())).orElse(BigDecimal.ZERO);
        cards.add(new Card("average", "Moyenne générale", average, "chart-line"));
        cards.add(new Card("absences", "Absences", String.valueOf(absences), "user-clock"));
        cards.add(new Card("unjustifiedAbsences", "Absences non justifiées", String.valueOf(unjustified),
                "circle-exclamation"));
        cards.add(new Card("balance", "Solde à payer (XAF)", balance.stripTrailingZeros().toPlainString(),
                "money-bill-wave"));
        List<ScheduleSlotResponse> slots = student.isPresent() ? scheduleService.mine() : List.of();
        return new DashboardResponse(Role.ETUDIANT, cards, upcoming(slots), news);
    }

    private DashboardResponse teacher(Optional<AcademicYear> year, List<AnnouncementResponse> news) {
        Optional<Teacher> teacher = currentUserService.currentTeacherIfAny();
        long courses = teacher.map(t -> courseRepository.countByTeacherId(t.getId())).orElse(0L);
        long students = teacher.flatMap(t -> year.map(y -> enrollmentRepository.countStudentsOfTeacher(t.getId(),
                y.getId()))).orElse(0L);
        long toGrade = teacher.flatMap(t -> year.map(y -> evaluationRepository.countUnpublishedForTeacher(t.getId(),
                y.getId()))).orElse(0L);
        List<Card> cards = List.of(
                new Card("courses", "Mes matières", String.valueOf(courses), "book-open"),
                new Card("students", "Mes étudiants", String.valueOf(students), "user-graduate"),
                new Card("evaluationsToGrade", "Évaluations à noter / publier", String.valueOf(toGrade),
                        "pen-to-square"));
        List<ScheduleSlotResponse> slots = teacher.isPresent() ? scheduleService.mine() : List.of();
        return new DashboardResponse(Role.ENSEIGNANT, cards, upcoming(slots), news);
    }

    private DashboardResponse scolarite(Optional<AcademicYear> year, List<AnnouncementResponse> news) {
        long validated = year.map(y -> enrollmentRepository.countByStatusAndAcademicYearId(EnrollmentStatus.VALIDATED,
                y.getId())).orElse(0L);
        List<Card> cards = List.of(
                new Card("pendingEnrollments", "Inscriptions en attente",
                        String.valueOf(enrollmentRepository.countByStatus(EnrollmentStatus.PENDING)), "hourglass-half"),
                new Card("validatedEnrollments", "Inscrits validés (année en cours)", String.valueOf(validated),
                        "circle-check"),
                new Card("unjustifiedAbsences", "Absences non justifiées",
                        String.valueOf(absenceRepository.countByJustifiedFalse()), "user-clock"),
                new Card("pendingDocuments", "Demandes de documents en attente",
                        String.valueOf(documentRequestRepository.countByStatusIn(
                                List.of(DocumentStatus.REQUESTED, DocumentStatus.IN_PROGRESS))), "file-lines"),
                new Card("openClaims", "Réclamations ouvertes",
                        String.valueOf(claimRepository.countByStatusIn(
                                List.of(ClaimStatus.OPEN, ClaimStatus.IN_PROGRESS))), "comment-dots"));
        return new DashboardResponse(Role.SCOLARITE, cards, List.of(), news);
    }

    private DashboardResponse admin(List<AnnouncementResponse> news) {
        Map<Role, Long> byRole = new EnumMap<>(Role.class);
        for (Role r : Role.values()) {
            byRole.put(r, 0L);
        }
        userRepository.countByRole().forEach(row -> byRole.put((Role) row[0], (Long) row[1]));
        List<Card> cards = new ArrayList<>();
        cards.add(new Card("usersAdmin", "Administrateurs", String.valueOf(byRole.get(Role.ADMIN)), "user-shield"));
        cards.add(new Card("usersScolarite", "Agents de scolarité", String.valueOf(byRole.get(Role.SCOLARITE)),
                "user-tie"));
        cards.add(new Card("usersEnseignant", "Enseignants", String.valueOf(byRole.get(Role.ENSEIGNANT)),
                "chalkboard-user"));
        cards.add(new Card("usersEtudiant", "Étudiants", String.valueOf(byRole.get(Role.ETUDIANT)), "user-graduate"));
        cards.add(new Card("activeUsers", "Comptes actifs", String.valueOf(userRepository.countByActiveTrue()),
                "user-check"));
        cards.add(new Card("logins7d", "Connexions (7 derniers jours)",
                String.valueOf(loginEventRepository.countByLoggedAtAfter(Instant.now().minus(Duration.ofDays(7)))),
                "right-to-bracket"));
        cards.add(new Card("emailsSent", "E-mails envoyés",
                String.valueOf(emailLogRepository.countByStatus(EmailStatus.SENT)), "envelope"));
        return new DashboardResponse(Role.ADMIN, cards, List.of(), news);
    }

    private List<ScheduleSlotResponse> upcoming(List<ScheduleSlotResponse> slots) {
        return ScheduleService.upcoming(slots, LocalDateTime.now(ZoneId.of(appProperties.timezone())), NEXT_SLOTS);
    }
}
