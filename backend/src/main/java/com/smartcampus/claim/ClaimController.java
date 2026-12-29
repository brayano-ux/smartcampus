package com.smartcampus.claim;

import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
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

@Tag(name = "Réclamations")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ClaimController {

    private final ClaimService service;

    @PostMapping("/claims")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STUDENT)
    public ClaimResponse create(@Valid @RequestBody ClaimRequest request) {
        return service.create(request);
    }

    @GetMapping("/claims")
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public List<ClaimResponse> list(@RequestParam(required = false) ClaimStatus status) {
        return service.search(status);
    }

    @PatchMapping("/claims/{id}")
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public ClaimResponse update(@PathVariable Long id, @Valid @RequestBody ClaimUpdateRequest request) {
        return service.update(id, request);
    }

    @GetMapping("/me/claims")
    @PreAuthorize(Roles.STUDENT)
    public List<ClaimResponse> mine() {
        return service.mine();
    }
}
