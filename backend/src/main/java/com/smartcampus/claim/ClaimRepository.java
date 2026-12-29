package com.smartcampus.claim;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClaimRepository extends JpaRepository<Claim, Long> {

    @EntityGraph(attributePaths = {"student", "student.user", "grade", "grade.evaluation",
        "grade.evaluation.course", "handledBy"})
    @Query("""
            select c from Claim c
              left join c.grade g left join g.evaluation ev left join ev.course co
            where (:status is null or c.status = :status)
              and (:teacherId is null or co.teacher.id = :teacherId)
            order by c.createdAt desc
            """)
    List<Claim> search(@Param("status") ClaimStatus status, @Param("teacherId") Long teacherId);

    @EntityGraph(attributePaths = {"student", "student.user", "grade", "grade.evaluation",
        "grade.evaluation.course", "grade.evaluation.course.teacher", "handledBy"})
    @Query("select c from Claim c where c.id = :id")
    Optional<Claim> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"student", "student.user", "grade", "grade.evaluation",
        "grade.evaluation.course", "handledBy"})
    @Query("select c from Claim c where c.student.id = :studentId order by c.createdAt desc")
    List<Claim> findByStudent(@Param("studentId") Long studentId);

    long countByStatusIn(List<ClaimStatus> statuses);
}
