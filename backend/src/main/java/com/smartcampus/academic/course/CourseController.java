package com.smartcampus.academic.course;

import com.smartcampus.security.CurrentUserService;
import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Structure académique")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService service;
    private final CurrentUserService currentUserService;

    @GetMapping("/courses")
    @PreAuthorize(Roles.AUTHENTICATED)
    public List<CourseResponse> list(@RequestParam(required = false) Long levelId,
                                     @RequestParam(required = false) Long teacherId,
                                     @RequestParam(required = false) Integer semester) {
        return service.list(levelId, teacherId, semester);
    }

    @GetMapping("/courses/{id}")
    @PreAuthorize(Roles.AUTHENTICATED)
    public CourseResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/courses")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public CourseResponse create(@Valid @RequestBody CourseRequest request) {
        return service.create(request);
    }

    @PutMapping("/courses/{id}")
    @PreAuthorize(Roles.STAFF)
    public CourseResponse update(@PathVariable Long id, @Valid @RequestBody CourseRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/courses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.STAFF)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    /** Matières de l'enseignant connecté. */
    @GetMapping("/me/courses")
    @PreAuthorize(Roles.TEACHER)
    public List<CourseResponse> myCourses() {
        return service.list(null, currentUserService.currentTeacher().getId(), null);
    }
}
