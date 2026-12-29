package com.smartcampus.grading;

import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.course.Course;
import com.smartcampus.academic.course.CourseAccessService;
import com.smartcampus.academic.course.CourseService;
import com.smartcampus.common.exception.BadRequestException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.enrollment.Enrollment;
import com.smartcampus.enrollment.EnrollmentRepository;
import com.smartcampus.notification.NotificationService;
import com.smartcampus.notification.NotificationType;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.user.AppUser;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Évaluations et saisie des notes (réservées à l'enseignant de la matière ou à la scolarité). */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EvaluationService {

    private static final BigDecimal MAX_GRADE = BigDecimal.valueOf(20);

    private final EvaluationRepository evaluationRepository;
    private final GradeRepository gradeRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseService courseService;
    private final CourseAccessService courseAccess;
    private final AcademicYearService academicYearService;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    public List<EvaluationResponse> listByCourse(Long courseId, Long academicYearId) {
        Course course = courseService.require(courseId);
        courseAccess.assertCanManage(course, true);
        Long yearId = academicYearService.resolve(academicYearId).getId();
        return evaluationRepository.findByCourseAndYear(courseId, yearId).stream()
                .map(EvaluationResponse::from).toList();
    }

    public EvaluationResponse get(Long id) {
        Evaluation e = require(id);
        courseAccess.assertCanManage(e.getCourse(), true);
        return EvaluationResponse.from(e);
    }

    public Evaluation require(Long id) {
        return evaluationRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Évaluation", id));
    }

    @Transactional
    public EvaluationResponse create(EvaluationRequest request) {
        Course course = courseService.require(request.courseId());
        courseAccess.assertCanManage(course, false);
        Evaluation e = new Evaluation();
        e.setCourse(course);
        e.setAcademicYear(academicYearService.current());
        apply(e, request);
        evaluationRepository.saveAndFlush(e);
        return EvaluationResponse.from(e);
    }

    @Transactional
    public EvaluationResponse update(Long id, EvaluationRequest request) {
        Evaluation e = require(id);
        courseAccess.assertCanManage(e.getCourse(), false);
        if (!e.getCourse().getId().equals(request.courseId())) {
            Course target = courseService.require(request.courseId());
            courseAccess.assertCanManage(target, false);
            e.setCourse(target);
        }
        apply(e, request);
        return EvaluationResponse.from(e);
    }

    @Transactional
    public void delete(Long id) {
        Evaluation e = require(id);
        courseAccess.assertCanManage(e.getCourse(), false);
        evaluationRepository.delete(e);
        evaluationRepository.flush();
    }

    /** Publie l'évaluation et notifie les étudiants inscrits au niveau. */
    @Transactional
    public EvaluationResponse publish(Long id) {
        Evaluation e = require(id);
        courseAccess.assertCanManage(e.getCourse(), false);
        if (!e.isPublished()) {
            e.setPublished(true);
            List<Long> userIds = enrolledStudents(e).stream().map(en -> en.getStudent().getUser().getId()).toList();
            notificationService.notifyAll(userIds, NotificationType.GRADE, "Nouvelles notes publiées",
                    "Les notes de « " + e.getTitle() + " » (" + e.getCourse().getCode() + " - "
                            + e.getCourse().getTitle() + ") sont disponibles.", "/grades");
        }
        return EvaluationResponse.from(e);
    }

    /** Grille de saisie : tous les étudiants VALIDATED du niveau, avec leur note éventuelle. */
    public List<GradeSheetRow> gradeSheet(Long evaluationId) {
        Evaluation e = require(evaluationId);
        courseAccess.assertCanManage(e.getCourse(), false);
        return buildSheet(e);
    }

    @Transactional
    public List<GradeSheetRow> saveGrades(Long evaluationId, List<GradeInput> inputs) {
        Evaluation e = require(evaluationId);
        courseAccess.assertCanManage(e.getCourse(), false);
        Map<Long, Student> enrolled = enrolledStudents(e).stream()
                .collect(Collectors.toMap(en -> en.getStudent().getId(), Enrollment::getStudent, (a, b) -> a));
        Map<Long, Grade> existing = gradeRepository.findByEvaluation(evaluationId).stream()
                .collect(Collectors.toMap(g -> g.getStudent().getId(), Function.identity()));
        AppUser me = currentUserService.currentUser();
        Set<Long> seen = new HashSet<>();
        for (GradeInput input : inputs) {
            validate(input, enrolled, seen);
            Grade grade = existing.get(input.studentId());
            if (input.value() == null) {
                if (grade != null) {
                    gradeRepository.delete(grade);
                }
                continue;
            }
            if (grade == null) {
                grade = new Grade();
                grade.setEvaluation(e);
                grade.setStudent(enrolled.get(input.studentId()));
            }
            grade.setValue(input.value().setScale(2, RoundingMode.HALF_UP));
            grade.setComment(input.comment() == null || input.comment().isBlank() ? null : input.comment().trim());
            grade.setEnteredBy(me);
            grade.setEnteredAt(Instant.now());
            gradeRepository.save(grade);
        }
        gradeRepository.flush();
        return buildSheet(e);
    }

    private static void validate(GradeInput input, Map<Long, Student> enrolled, Set<Long> seen) {
        if (input == null || input.studentId() == null) {
            throw new BadRequestException("Chaque ligne doit préciser studentId");
        }
        if (!enrolled.containsKey(input.studentId())) {
            throw new BadRequestException("L'étudiant " + input.studentId() + " n'est pas inscrit à ce niveau");
        }
        if (!seen.add(input.studentId())) {
            throw new BadRequestException("L'étudiant " + input.studentId() + " apparaît plusieurs fois");
        }
        if (input.value() != null && (input.value().signum() < 0 || input.value().compareTo(MAX_GRADE) > 0)) {
            throw new BadRequestException("La note doit être comprise entre 0 et 20");
        }
    }

    private List<GradeSheetRow> buildSheet(Evaluation e) {
        Map<Long, Grade> grades = gradeRepository.findByEvaluation(e.getId()).stream()
                .collect(Collectors.toMap(g -> g.getStudent().getId(), Function.identity()));
        return enrolledStudents(e).stream().map(en -> {
            Student s = en.getStudent();
            Grade g = grades.get(s.getId());
            return new GradeSheetRow(s.getId(), s.getMatricule(), s.getUser().getFullName(),
                    g != null ? g.getValue() : null, g != null ? g.getComment() : null);
        }).toList();
    }

    private List<Enrollment> enrolledStudents(Evaluation e) {
        return enrollmentRepository.findValidatedByLevelAndYear(e.getCourse().getLevel().getId(),
                e.getAcademicYear().getId());
    }

    private static void apply(Evaluation e, EvaluationRequest r) {
        e.setTitle(r.title().trim());
        e.setType(r.type());
        e.setWeight(r.weight());
        e.setEvalDate(r.evalDate());
    }
}
