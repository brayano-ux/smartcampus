package com.smartcampus.document;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DocumentRequestRepository extends JpaRepository<DocumentRequest, Long> {

    @EntityGraph(attributePaths = {"student", "student.user", "processedBy"})
    @Query("select d from DocumentRequest d where (:status is null or d.status = :status) order by d.requestedAt desc")
    List<DocumentRequest> search(@Param("status") DocumentStatus status);

    @EntityGraph(attributePaths = {"student", "student.user", "processedBy"})
    @Query("select d from DocumentRequest d where d.id = :id")
    Optional<DocumentRequest> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"student", "student.user", "processedBy"})
    @Query("select d from DocumentRequest d where d.student.id = :studentId order by d.requestedAt desc")
    List<DocumentRequest> findByStudent(@Param("studentId") Long studentId);

    long countByStatusIn(List<DocumentStatus> statuses);
}
