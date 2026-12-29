package com.smartcampus.teacher;

import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Enseignants")
@RestController
@RequestMapping("/api/teachers")
@RequiredArgsConstructor
public class TeacherController {

    private final TeacherService teacherService;

    @GetMapping
    @PreAuthorize(Roles.AUTHENTICATED)
    public List<TeacherResponse> list(@RequestParam(required = false) Long departmentId) {
        return teacherService.list(departmentId);
    }

    @GetMapping("/{id}")
    @PreAuthorize(Roles.AUTHENTICATED)
    public TeacherResponse get(@PathVariable Long id) {
        return teacherService.get(id);
    }
}
