package com.smartcampus.student;

import com.smartcampus.common.PageResponse;
import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Étudiants")
@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService service;

    @GetMapping
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public PageResponse<StudentResponse> list(@RequestParam(required = false) Long levelId,
                                              @RequestParam(required = false) String search,
                                              @ParameterObject @PageableDefault(size = 20, sort = "user.lastName",
                                                      direction = Sort.Direction.ASC) Pageable pageable) {
        return service.search(levelId, search, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public StudentResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize(Roles.STAFF)
    public StudentResponse update(@PathVariable Long id, @Valid @RequestBody StudentUpdateRequest request) {
        return service.update(id, request);
    }
}
