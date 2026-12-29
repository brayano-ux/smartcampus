package com.smartcampus.enrollment;

import com.smartcampus.common.PageResponse;
import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Inscriptions")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class EnrollmentController {

    private final EnrollmentService service;

    @GetMapping("/enrollments")
    @PreAuthorize(Roles.STAFF)
    public PageResponse<EnrollmentResponse> list(@RequestParam(required = false) EnrollmentStatus status,
                                                 @RequestParam(required = false) Long academicYearId,
                                                 @RequestParam(required = false) Long levelId,
                                                 @ParameterObject @PageableDefault(size = 20, sort = "enrolledAt",
                                                         direction = Sort.Direction.DESC) Pageable pageable) {
        return service.search(status, academicYearId, levelId, pageable);
    }

    @GetMapping("/enrollments/{id}")
    @PreAuthorize(Roles.STAFF)
    public EnrollmentResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/enrollments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public EnrollmentResponse create(@Valid @RequestBody EnrollmentRequest request) {
        return service.create(request);
    }

    @PatchMapping("/enrollments/{id}/validate")
    @PreAuthorize(Roles.STAFF)
    public EnrollmentResponse validate(@PathVariable Long id) {
        return service.validate(id);
    }

    @PatchMapping("/enrollments/{id}/reject")
    @PreAuthorize(Roles.STAFF)
    public EnrollmentResponse reject(@PathVariable Long id, @Valid @RequestBody RejectEnrollmentRequest request) {
        return service.reject(id, request.reason());
    }

    @GetMapping("/me/enrollments")
    @PreAuthorize(Roles.STUDENT)
    public List<EnrollmentResponse> mine() {
        return service.mine();
    }
}
