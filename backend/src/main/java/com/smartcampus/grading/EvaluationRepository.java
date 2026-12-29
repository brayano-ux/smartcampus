package com.smartcampus.grading;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EvaluationRepository extends JpaRepository<Evaluation, Long> {

    @Query("""
            select e from Evaluation e join fetch e.course join fetch e.academicYear
            where e.course.id = :courseId and e.academicYear.id = :yearId
            order by e.evalDate nulls last, e.id
            """)
    List<Evaluation> findByCourseAndYear(@Param("courseId") Long courseId, @Param("yearId") Long yearId);

    @Query("""
            select e from Evaluation e
              join fetch e.course c join fetch c.level l join fetch l.program
              left join fetch c.teacher t left join fetch t.user
              join fetch e.academicYear
            where e.id = :id
            """)
    Optional<Evaluation> findDetailedById(@Param("id") Long id);

    @Query("""
            select e from Evaluation e join fetch e.course c
            where c.level.id = :levelId and e.academicYear.id = :yearId
              and (:publishedOnly = false or e.published = true)
            order by e.evalDate nulls last, e.id
            """)
    List<Evaluation> findForTranscript(@Param("levelId") Long levelId, @Param("yearId") Long yearId,
                                       @Param("publishedOnly") boolean publishedOnly);

    @Query("""
            select count(e) from Evaluation e
            where e.course.teacher.id = :teacherId and e.academicYear.id = :yearId and e.published = false
            """)
    long countUnpublishedForTeacher(@Param("teacherId") Long teacherId, @Param("yearId") Long yearId);
}
