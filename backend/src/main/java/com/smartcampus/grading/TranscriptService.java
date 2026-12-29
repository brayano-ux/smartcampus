package com.smartcampus.grading;

import com.smartcampus.academic.academicyear.AcademicYear;
import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.course.Course;
import com.smartcampus.academic.course.CourseRepository;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.enrollment.Enrollment;
import com.smartcampus.enrollment.EnrollmentRepository;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentService;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TranscriptService {

    private final StudentService studentService;
    private final AcademicYearService academicYearService;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final EvaluationRepository evaluationRepository;
    private final GradeRepository gradeRepository;
    private final CurrentUserService currentUserService;

    /** Relevé de l'étudiant connecté : évaluations publiées uniquement. */
    public TranscriptResponse mine(Long academicYearId) {
        Student me = currentUserService.currentStudent();
        return build(studentService.require(me.getId()), academicYearService.resolve(academicYearId), true);
    }

    /** Relevé complet (scolarité / administration). */
    public TranscriptResponse forStudent(Long studentId, Long academicYearId) {
        return build(studentService.require(studentId), academicYearService.resolve(academicYearId), false);
    }

    /** Moyenne générale (évaluations publiées) ou vide si l'étudiant n'est pas inscrit. */
    public Optional<BigDecimal> publishedGeneralAverage(Long studentId, AcademicYear year) {
        return enrollmentRepository.findByStudentAndYear(studentId, year.getId())
                .map(en -> build(studentService.require(studentId), year, true).generalAverage());
    }

    TranscriptResponse build(Student student, AcademicYear year, boolean publishedOnly) {
        Enrollment enrollment = enrollmentRepository.findByStudentAndYear(student.getId(), year.getId())
                .orElseThrow(() -> new NotFoundException("Aucune inscription de l'étudiant pour l'année "
                        + year.getLabel()));
        Long levelId = enrollment.getLevel().getId();
        List<Course> courses = courseRepository.search(levelId, null, null);
        Map<Long, List<Evaluation>> evaluationsByCourse = evaluationRepository
                .findForTranscript(levelId, year.getId(), publishedOnly).stream()
                .collect(Collectors.groupingBy(e -> e.getCourse().getId()));
        Map<Long, Grade> gradesByEvaluation = gradeRepository.findByStudentAndYear(student.getId(), year.getId())
                .stream().collect(Collectors.toMap(g -> g.getEvaluation().getId(), Function.identity()));

        List<TranscriptResponse.CourseLine> lines = new ArrayList<>();
        List<TranscriptCalculator.CourseResult> results = new ArrayList<>();
        int creditsTotal = 0;
        for (Course course : courses) {
            List<TranscriptResponse.GradeLine> gradeLines = new ArrayList<>();
            List<TranscriptCalculator.GradeEntry> entries = new ArrayList<>();
            for (Evaluation ev : evaluationsByCourse.getOrDefault(course.getId(), List.of())) {
                Grade g = gradesByEvaluation.get(ev.getId());
                BigDecimal value = g != null ? g.getValue() : null;
                gradeLines.add(new TranscriptResponse.GradeLine(ev.getTitle(), ev.getType(), ev.getWeight(), value));
                entries.add(new TranscriptCalculator.GradeEntry(ev.getType(), ev.getWeight(), value));
            }
            BigDecimal average = TranscriptCalculator.courseAverage(entries);
            int credits = course.getCredits();
            creditsTotal += credits;
            results.add(new TranscriptCalculator.CourseResult(average, course.getCoefficient(), credits));
            lines.add(new TranscriptResponse.CourseLine(course.getId(), course.getCode(), course.getTitle(),
                    course.getSemester().intValue(), credits, course.getCoefficient(), gradeLines, average,
                    TranscriptCalculator.isValidated(average)));
        }
        return new TranscriptResponse(student.getId(), student.getUser().getFullName(), student.getMatricule(),
                year.getLabel(), enrollment.getLevel().getName(), lines,
                TranscriptCalculator.generalAverage(results), TranscriptCalculator.creditsEarned(results),
                creditsTotal);
    }
}
