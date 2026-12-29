package com.smartcampus.library;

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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Bibliothèque")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LibraryController {

    private final LibraryService service;

    @GetMapping("/books")
    @PreAuthorize(Roles.AUTHENTICATED)
    public PageResponse<BookResponse> books(@RequestParam(required = false) String search,
                                            @ParameterObject @PageableDefault(size = 20, sort = "title",
                                                    direction = Sort.Direction.ASC) Pageable pageable) {
        return service.search(search, pageable);
    }

    @GetMapping("/books/{id}")
    @PreAuthorize(Roles.AUTHENTICATED)
    public BookResponse book(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/books")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public BookResponse createBook(@Valid @RequestBody BookRequest request) {
        return service.create(request);
    }

    @PutMapping("/books/{id}")
    @PreAuthorize(Roles.STAFF)
    public BookResponse updateBook(@PathVariable Long id, @Valid @RequestBody BookRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/books/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.STAFF)
    public void deleteBook(@PathVariable Long id) {
        service.delete(id);
    }

    @PostMapping("/loans")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public LoanResponse borrow(@Valid @RequestBody LoanRequest request) {
        return service.borrow(request);
    }

    @PatchMapping("/loans/{id}/return")
    @PreAuthorize(Roles.STAFF)
    public LoanResponse giveBack(@PathVariable Long id) {
        return service.giveBack(id);
    }

    @GetMapping("/loans")
    @PreAuthorize(Roles.STAFF)
    public List<LoanResponse> loans(@RequestParam(defaultValue = "false") boolean active) {
        return service.loans(active);
    }

    @GetMapping("/me/loans")
    @PreAuthorize(Roles.AUTHENTICATED)
    public List<LoanResponse> myLoans() {
        return service.myLoans();
    }
}
