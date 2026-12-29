package com.smartcampus.absence;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AbsenceRepository extends JpaRepository<Absence, Long> {

    @EntityGraph(attributePaths = {"student", "student.user", "scheduleSlot", "scheduleSlot.course"})
    @Query(value = """
            select a from Absence a
            where (:studentId is null or a.student.id = :studentId)
              and (:courseId is null or a.scheduleSlot.course.id = :courseId)
              and (:justified is null or a.justified = :justified)
              and (:teacherId is null or a.scheduleSlot.course.teacher.id = :teacherId)
            """,
            countQuery = """
            select count(a) from Absence a
            where (:studentId is null or a.student.id = :studentId)
              and (:courseId is null or a.scheduleSlot.course.id = :courseId)
              and (:justified is null or a.justified = :justified)
              and (:teacherId is null or a.scheduleSlot.course.teacher.id = :teacherId)
            """)
    Page<Absence> search(@Param("studentId") Long studentId, @Param("courseId") Long courseId,
                         @Param("justified") Boolean justified, @Param("teacherId") Long teacherId,
                         Pageable pageable);

    @EntityGraph(attributePaths = {"student", "student.user", "scheduleSlot", "scheduleSlot.course",
        "scheduleSlot.course.teacher"})
    @Query("select a from Absence a where a.id = :id")
    Optional<Absence> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"student", "student.user", "scheduleSlot", "scheduleSlot.course"})
    @Query("select a from Absence a where a.student.id = :studentId order by a.absenceDate desc, a.id desc")
    List<Absence> findByStudent(@Param("studentId") Long studentId);

    boolean existsByStudentIdAndScheduleSlotIdAndAbsenceDate(Long studentId, Long slotId, LocalDate date);

    long countByStudentId(Long studentId);

    long countByStudentIdAndJustifiedFalse(Long studentId);

    long countByJustifiedFalse();
}
