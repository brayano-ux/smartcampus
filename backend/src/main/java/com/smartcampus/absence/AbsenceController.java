package com.smartcampus.absence;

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
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Absences")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AbsenceController {

    private final AbsenceService service;

    @PostMapping("/absences")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public List<AbsenceResponse> record(@Valid @RequestBody AbsenceRequest request) {
        return service.record(request);
    }

    @GetMapping("/absences")
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public PageResponse<AbsenceResponse> list(@RequestParam(required = false) Long studentId,
                                              @RequestParam(required = false) Long courseId,
                                              @RequestParam(required = false) Boolean justified,
                                              @ParameterObject @PageableDefault(size = 20, sort = "absenceDate",
                                                      direction = Sort.Direction.DESC) Pageable pageable) {
        return service.search(studentId, courseId, justified, pageable);
    }

    @PatchMapping("/absences/{id}/justify")
    @PreAuthorize(Roles.SCOLARITE)
    public AbsenceResponse justify(@PathVariable Long id, @Valid @RequestBody JustifyAbsenceRequest request) {
        return service.justify(id, request.justification());
    }

    @DeleteMapping("/absences/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/me/absences")
    @PreAuthorize(Roles.STUDENT)
    public List<AbsenceResponse> mine() {
        return service.mine();
    }
}
