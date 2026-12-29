package com.smartcampus.academic.course;

import com.smartcampus.academic.level.LevelService;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.teacher.TeacherService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CourseService {

    private final CourseRepository courseRepository;
    private final LevelService levelService;
    private final TeacherService teacherService;

    public List<CourseResponse> list(Long levelId, Long teacherId, Integer semester) {
        return courseRepository.search(levelId, teacherId, semester != null ? semester.shortValue() : null)
                .stream().map(CourseResponse::from).toList();
    }

    public CourseResponse get(Long id) {
        return CourseResponse.from(require(id));
    }

    /** Matière avec niveau, filière et enseignant chargés. */
    public Course require(Long id) {
        return courseRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Matière", id));
    }

    @Transactional
    public CourseResponse create(CourseRequest request) {
        if (courseRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("La matière « " + request.code() + " » existe déjà");
        }
        Course c = new Course();
        apply(c, request);
        return CourseResponse.from(courseRepository.save(c));
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest request) {
        Course c = require(id);
        if (courseRepository.existsByCodeIgnoreCaseAndIdNot(request.code(), id)) {
            throw new ConflictException("La matière « " + request.code() + " » existe déjà");
        }
        apply(c, request);
        return CourseResponse.from(c);
    }

    @Transactional
    public void delete(Long id) {
        courseRepository.delete(require(id));
        courseRepository.flush();
    }

    private void apply(Course c, CourseRequest r) {
        c.setCode(r.code().trim().toUpperCase());
        c.setTitle(r.title().trim());
        c.setCredits(r.credits().shortValue());
        c.setCoefficient(r.coefficient());
        c.setHours(r.hours() != null ? r.hours().shortValue() : 0);
        c.setSemester(r.semester().shortValue());
        c.setLevel(levelService.require(r.levelId()));
        c.setTeacher(r.teacherId() != null ? teacherService.require(r.teacherId()) : null);
    }
}
