package com.smartcampus.finance;

import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.level.LevelService;
import com.smartcampus.common.Strings;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.enrollment.Enrollment;
import com.smartcampus.enrollment.EnrollmentService;
import com.smartcampus.enrollment.EnrollmentStatus;
import com.smartcampus.notification.NotificationService;
import com.smartcampus.notification.NotificationType;
import com.smartcampus.security.CurrentUserService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FinanceService {

    public static final String DEFAULT_CURRENCY = "XAF";

    private final TuitionFeeRepository feeRepository;
    private final PaymentRepository paymentRepository;
    private final AcademicYearService academicYearService;
    private final LevelService levelService;
    private final EnrollmentService enrollmentService;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    // ------------------------------------------------------------------ frais

    public List<FeeResponse> listFees(Long academicYearId, Long levelId) {
        return feeRepository.search(academicYearId, levelId).stream().map(FeeResponse::from).toList();
    }

    public FeeResponse getFee(Long id) {
        return FeeResponse.from(requireFee(id));
    }

    @Transactional
    public FeeResponse createFee(FeeRequest request) {
        TuitionFee f = new TuitionFee();
        applyFee(f, request);
        feeRepository.saveAndFlush(f);
        return FeeResponse.from(f);
    }

    @Transactional
    public FeeResponse updateFee(Long id, FeeRequest request) {
        TuitionFee f = requireFee(id);
        applyFee(f, request);
        feeRepository.flush();
        return FeeResponse.from(f);
    }

    @Transactional
    public void deleteFee(Long id) {
        feeRepository.delete(requireFee(id));
    }

    private TuitionFee requireFee(Long id) {
        return feeRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Frais", id));
    }

    private void applyFee(TuitionFee f, FeeRequest r) {
        f.setAcademicYear(academicYearService.require(r.academicYearId()));
        f.setLevel(levelService.require(r.levelId()));
        f.setLabel(r.label().trim());
        f.setAmount(r.amount());
        f.setCurrency(Strings.hasText(r.currency()) ? r.currency() : DEFAULT_CURRENCY);
    }

    // ------------------------------------------------------------- paiements

    public List<PaymentResponse> listPayments(Long enrollmentId) {
        return paymentRepository.search(enrollmentId).stream().map(PaymentResponse::from).toList();
    }

    @Transactional
    public PaymentResponse recordPayment(PaymentRequest request) {
        Enrollment enrollment = enrollmentService.require(request.enrollmentId());
        if (enrollment.getStatus() == EnrollmentStatus.REJECTED) {
            throw new ConflictException("Impossible d'enregistrer un paiement sur une inscription rejetée");
        }
        String reference = Strings.trimToNull(request.reference());
        if (reference != null && paymentRepository.existsByReferenceIgnoreCase(reference)) {
            throw new ConflictException("La référence de paiement « " + reference + " » existe déjà");
        }
        Payment p = new Payment();
        p.setEnrollment(enrollment);
        p.setAmount(request.amount());
        p.setMethod(request.method());
        p.setReference(reference);
        p.setRecordedBy(currentUserService.currentUser());
        paymentRepository.saveAndFlush(p);
        notificationService.notify(enrollment.getStudent().getUser().getId(), NotificationType.PAYMENT,
                "Paiement enregistré", "Un paiement de " + request.amount().stripTrailingZeros().toPlainString()
                        + " " + DEFAULT_CURRENCY + " a été enregistré sur votre compte.", "/finance");
        return PaymentResponse.from(p);
    }

    // ---------------------------------------------------------- vue étudiant

    public FinanceSummaryResponse mine() {
        var student = currentUserService.currentStudent();
        return summary(enrollmentService.currentEnrollment(student.getId()));
    }

    /** Solde dû de l'étudiant pour l'année courante. */
    public BigDecimal balanceFor(Long studentId) {
        return summary(enrollmentService.currentEnrollment(studentId)).balance();
    }

    private FinanceSummaryResponse summary(Optional<Enrollment> enrollment) {
        if (enrollment.isEmpty() || enrollment.get().getStatus() == EnrollmentStatus.REJECTED) {
            return new FinanceSummaryResponse(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, DEFAULT_CURRENCY,
                    List.of(), List.of());
        }
        Enrollment e = enrollment.get();
        List<FeeResponse> fees = feeRepository.search(e.getAcademicYear().getId(), e.getLevel().getId()).stream()
                .map(FeeResponse::from).toList();
        List<PaymentResponse> payments = paymentRepository.search(e.getId()).stream()
                .map(PaymentResponse::from).toList();
        BigDecimal due = fees.stream().map(FeeResponse::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = payments.stream().map(PaymentResponse::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        String currency = fees.isEmpty() ? DEFAULT_CURRENCY : fees.getFirst().currency();
        return new FinanceSummaryResponse(due, paid, due.subtract(paid).max(BigDecimal.ZERO), currency, fees, payments);
    }
}
