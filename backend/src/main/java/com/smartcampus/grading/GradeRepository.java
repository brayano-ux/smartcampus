package com.smartcampus.grading;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GradeRepository extends JpaRepository<Grade, Long> {

    @Query("select g from Grade g where g.evaluation.id = :evaluationId")
    List<Grade> findByEvaluation(@Param("evaluationId") Long evaluationId);

    @Query("""
            select g from Grade g join fetch g.evaluation e
            where g.student.id = :studentId and e.academicYear.id = :yearId
            """)
    List<Grade> findByStudentAndYear(@Param("studentId") Long studentId, @Param("yearId") Long yearId);

    @Query("""
            select g from Grade g
              join fetch g.evaluation e join fetch e.course c left join fetch c.teacher t left join fetch t.user
              join fetch g.student s
            where g.id = :id
            """)
    Optional<Grade> findDetailedById(@Param("id") Long id);
}
