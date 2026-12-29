package com.smartcampus.finance;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @EntityGraph(attributePaths = {"enrollment", "enrollment.student", "enrollment.student.user", "recordedBy"})
    @Query("""
            select p from Payment p
            where (:enrollmentId is null or p.enrollment.id = :enrollmentId)
            order by p.paidAt desc
            """)
    List<Payment> search(@Param("enrollmentId") Long enrollmentId);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.enrollment.id = :enrollmentId")
    BigDecimal totalPaid(@Param("enrollmentId") Long enrollmentId);

    boolean existsByReferenceIgnoreCase(String reference);
}
