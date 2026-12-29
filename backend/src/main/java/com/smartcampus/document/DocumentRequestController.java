package com.smartcampus.document;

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

@Tag(name = "Demandes de documents")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DocumentRequestController {

    private final DocumentRequestService service;

    @PostMapping("/document-requests")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STUDENT)
    public DocumentRequestResponse create(@Valid @RequestBody CreateDocumentRequest request) {
        return service.create(request);
    }

    @GetMapping("/document-requests")
    @PreAuthorize(Roles.STAFF)
    public List<DocumentRequestResponse> list(@RequestParam(required = false) DocumentStatus status) {
        return service.search(status);
    }

    @PatchMapping("/document-requests/{id}/status")
    @PreAuthorize(Roles.STAFF)
    public DocumentRequestResponse updateStatus(@PathVariable Long id,
                                                @Valid @RequestBody DocumentStatusRequest request) {
        return service.updateStatus(id, request.status());
    }

    @GetMapping("/me/document-requests")
    @PreAuthorize(Roles.STUDENT)
    public List<DocumentRequestResponse> mine() {
        return service.mine();
    }
}
