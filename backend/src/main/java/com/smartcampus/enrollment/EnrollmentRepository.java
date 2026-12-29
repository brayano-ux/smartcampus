package com.smartcampus.enrollment;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    @EntityGraph(attributePaths = {"student", "student.user", "academicYear", "level", "level.program"})
    @Query(value = """
            select e from Enrollment e
            where (:status is null or e.status = :status)
              and (:yearId is null or e.academicYear.id = :yearId)
              and (:levelId is null or e.level.id = :levelId)
            """,
            countQuery = """
            select count(e) from Enrollment e
            where (:status is null or e.status = :status)
              and (:yearId is null or e.academicYear.id = :yearId)
              and (:levelId is null or e.level.id = :levelId)
            """)
    Page<Enrollment> search(@Param("status") EnrollmentStatus status, @Param("yearId") Long yearId,
                            @Param("levelId") Long levelId, Pageable pageable);

    @EntityGraph(attributePaths = {"student", "student.user", "academicYear", "level", "level.program"})
    @Query("select e from Enrollment e where e.id = :id")
    Optional<Enrollment> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"student", "student.user", "academicYear", "level", "level.program"})
    @Query("select e from Enrollment e where e.student.id = :studentId order by e.academicYear.startDate desc")
    List<Enrollment> findByStudent(@Param("studentId") Long studentId);

    @EntityGraph(attributePaths = {"academicYear", "level", "level.program"})
    @Query("select e from Enrollment e where e.student.id = :studentId and e.academicYear.id = :yearId")
    Optional<Enrollment> findByStudentAndYear(@Param("studentId") Long studentId, @Param("yearId") Long yearId);

    @EntityGraph(attributePaths = {"level", "level.program"})
    @Query("select e from Enrollment e where e.student.id in :studentIds and e.academicYear.id = :yearId")
    List<Enrollment> findByStudentsAndYear(@Param("studentIds") Collection<Long> studentIds,
                                           @Param("yearId") Long yearId);

    /** Étudiants inscrits (VALIDATED) à un niveau pour une année, triés par nom. */
    @EntityGraph(attributePaths = {"student", "student.user"})
    @Query("""
            select e from Enrollment e
            where e.level.id = :levelId and e.academicYear.id = :yearId and e.status = 'VALIDATED'
            order by e.student.user.lastName, e.student.user.firstName
            """)
    List<Enrollment> findValidatedByLevelAndYear(@Param("levelId") Long levelId, @Param("yearId") Long yearId);

    boolean existsByStudentIdAndAcademicYearId(Long studentId, Long academicYearId);

    long countByStatus(EnrollmentStatus status);

    long countByStatusAndAcademicYearId(EnrollmentStatus status, Long academicYearId);

    @Query("""
            select count(distinct e.student.id) from Enrollment e, Course c
            where c.level = e.level and c.teacher.id = :teacherId
              and e.academicYear.id = :yearId and e.status = 'VALIDATED'
            """)
    long countStudentsOfTeacher(@Param("teacherId") Long teacherId, @Param("yearId") Long yearId);
}
