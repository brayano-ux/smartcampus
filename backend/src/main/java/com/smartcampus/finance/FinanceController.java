package com.smartcampus.finance;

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

@Tag(name = "Frais et paiements")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FinanceController {

    private final FinanceService service;

    @GetMapping("/fees")
    @PreAuthorize(Roles.AUTHENTICATED)
    public List<FeeResponse> fees(@RequestParam(required = false) Long academicYearId,
                                  @RequestParam(required = false) Long levelId) {
        return service.listFees(academicYearId, levelId);
    }

    @GetMapping("/fees/{id}")
    @PreAuthorize(Roles.AUTHENTICATED)
    public FeeResponse fee(@PathVariable Long id) {
        return service.getFee(id);
    }

    @PostMapping("/fees")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.STAFF)
    public FeeResponse createFee(@Valid @RequestBody FeeRequest request) {
        return service.createFee(request);
    }

    @PutMapping("/fees/{id}")
    @PreAuthorize(Roles.STAFF)
    public FeeResponse updateFee(@PathVariable Long id, @Valid @RequestBody FeeRequest request) {
        return service.updateFee(id, request);
    }

    @DeleteMapping("/fees/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.STAFF)
    public void deleteFee(@PathVariable Long id) {
        service.deleteFee(id);
    }

    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.SCOLARITE)
    public PaymentResponse recordPayment(@Valid @RequestBody PaymentRequest request) {
        return service.recordPayment(request);
    }

    @GetMapping("/payments")
    @PreAuthorize(Roles.STAFF)
    public List<PaymentResponse> payments(@RequestParam(required = false) Long enrollmentId) {
        return service.listPayments(enrollmentId);
    }

    @GetMapping("/me/finance")
    @PreAuthorize(Roles.STUDENT)
    public FinanceSummaryResponse mine() {
        return service.mine();
    }
}
