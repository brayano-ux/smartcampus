package com.smartcampus.student;

import com.smartcampus.academic.academicyear.AcademicYear;
import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.common.PageResponse;
import com.smartcampus.common.Sorts;
import com.smartcampus.common.Strings;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.enrollment.Enrollment;
import com.smartcampus.enrollment.EnrollmentRepository;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudentService {

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AcademicYearService academicYearService;

    public PageResponse<StudentResponse> search(Long levelId, String search, Pageable pageable) {
        Long yearId = academicYearService.findCurrent().map(AcademicYear::getId).orElse(null);
        Pageable sorted = Sorts.remap(pageable, Map.of("lastName", "user.lastName", "firstName", "user.firstName",
                "email", "user.email"));
        Page<Student> page = studentRepository.search(Strings.likePattern(search), levelId, yearId, sorted);
        Map<Long, String> levels = currentLevels(page.getContent().stream().map(Student::getId).toList(), yearId);
        return PageResponse.of(page, s -> StudentResponse.from(s, levels.get(s.getId())));
    }

    public StudentResponse get(Long id) {
        Student s = require(id);
        return toResponse(s);
    }

    public Student require(Long id) {
        return studentRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Étudiant", id));
    }

    public StudentResponse toResponse(Student s) {
        Long yearId = academicYearService.findCurrent().map(AcademicYear::getId).orElse(null);
        return StudentResponse.from(s, currentLevels(List.of(s.getId()), yearId).get(s.getId()));
    }

    @Transactional
    public StudentResponse update(Long id, StudentUpdateRequest r) {
        Student s = require(id);
        var u = s.getUser();
        u.setFirstName(r.firstName().trim());
        u.setLastName(r.lastName().trim());
        u.setPhone(Strings.trimToNull(r.phone()));
        s.setBirthDate(r.birthDate());
        s.setBirthPlace(Strings.trimToNull(r.birthPlace()));
        s.setGender(Strings.trimToNull(r.gender()));
        s.setAddress(Strings.trimToNull(r.address()));
        s.setGuardianName(Strings.trimToNull(r.guardianName()));
        s.setGuardianPhone(Strings.trimToNull(r.guardianPhone()));
        return toResponse(s);
    }

    /** Niveau de l'année courante (« L1 - Licence Génie Logiciel ») pour chaque étudiant. */
    private Map<Long, String> currentLevels(List<Long> studentIds, Long yearId) {
        if (yearId == null || studentIds.isEmpty()) {
            return Map.of();
        }
        return enrollmentRepository.findByStudentsAndYear(studentIds, yearId).stream()
                .collect(Collectors.toMap(e -> e.getStudent().getId(), (Enrollment e) -> e.getLevel().getDisplayName(),
                        (a, b) -> a));
    }
}
