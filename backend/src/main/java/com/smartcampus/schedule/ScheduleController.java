package com.smartcampus.schedule;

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

@Tag(name = "Emploi du temps")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ScheduleController {

    private final ScheduleService service;

    @GetMapping("/schedule")
    @PreAuthorize(Roles.AUTHENTICATED)
    public List<ScheduleSlotResponse> list(@RequestParam(required = false) Long levelId,
                                           @RequestParam(required = false) Long teacherId,
                                           @RequestParam(required = false) Long roomId,
                                           @RequestParam(required = false) Long academicYearId) {
        return service.search(levelId, teacherId, roomId, academicYearId);
    }

    @GetMapping("/schedule/{id}")
    @PreAuthorize(Roles.AUTHENTICATED)
    public ScheduleSlotResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/schedule")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public ScheduleSlotResponse create(@Valid @RequestBody ScheduleSlotRequest request) {
        return service.create(request);
    }

    @PutMapping("/schedule/{id}")
    @PreAuthorize(Roles.STAFF)
    public ScheduleSlotResponse update(@PathVariable Long id, @Valid @RequestBody ScheduleSlotRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/schedule/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.STAFF)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/me/schedule")
    @PreAuthorize("hasAnyRole('ETUDIANT','ENSEIGNANT')")
    public List<ScheduleSlotResponse> mine() {
        return service.mine();
    }
}
