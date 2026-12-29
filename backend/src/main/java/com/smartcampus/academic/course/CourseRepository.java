package com.smartcampus.academic.course;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CourseRepository extends JpaRepository<Course, Long> {

    @Query("""
            select c from Course c join fetch c.level l join fetch l.program
              left join fetch c.teacher t left join fetch t.user
            where (:levelId is null or l.id = :levelId)
              and (:teacherId is null or t.id = :teacherId)
              and (:semester is null or c.semester = :semester)
            order by c.semester, c.code
            """)
    List<Course> search(@Param("levelId") Long levelId, @Param("teacherId") Long teacherId,
                        @Param("semester") Short semester);

    @Query("""
            select c from Course c join fetch c.level l join fetch l.program
              left join fetch c.teacher t left join fetch t.user
            where c.id = :id
            """)
    Optional<Course> findDetailedById(@Param("id") Long id);

    long countByTeacherId(Long teacherId);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);
}
