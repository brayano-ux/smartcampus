package com.smartcampus.finance;

import java.math.BigDecimal;
import java.util.List;

/** Situation financière de l'étudiant pour l'année courante. */
public record FinanceSummaryResponse(BigDecimal totalDue, BigDecimal totalPaid, BigDecimal balance, String currency,
                                     List<FeeResponse> fees, List<PaymentResponse> payments) {
}
