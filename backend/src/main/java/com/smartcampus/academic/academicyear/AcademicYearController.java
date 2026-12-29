package com.smartcampus.academic.academicyear;

import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Structure académique")
@RestController
@RequestMapping("/api/academic-years")
@RequiredArgsConstructor
public class AcademicYearController {

    private final AcademicYearService service;

    @GetMapping
    @PreAuthorize(Roles.AUTHENTICATED)
    public List<AcademicYearResponse> list() {
        return service.list();
    }

    @GetMapping("/current")
    @PreAuthorize(Roles.AUTHENTICATED)
    public AcademicYearResponse current() {
        return service.getCurrent();
    }

    @GetMapping("/{id}")
    @PreAuthorize(Roles.AUTHENTICATED)
    public AcademicYearResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public AcademicYearResponse create(@Valid @RequestBody AcademicYearRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize(Roles.STAFF)
    public AcademicYearResponse update(@PathVariable Long id, @Valid @RequestBody AcademicYearRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/current")
    @PreAuthorize(Roles.STAFF)
    public AcademicYearResponse setCurrent(@PathVariable Long id) {
        return service.setCurrent(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.STAFF)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
