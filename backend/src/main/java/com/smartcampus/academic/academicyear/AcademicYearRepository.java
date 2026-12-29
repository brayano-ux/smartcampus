package com.smartcampus.academic.academicyear;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AcademicYearRepository extends JpaRepository<AcademicYear, Long> {

    Optional<AcademicYear> findByCurrentTrue();

    List<AcademicYear> findAllByOrderByStartDateDesc();

    boolean existsByLabel(String label);

    boolean existsByLabelAndIdNot(String label, Long id);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update AcademicYear a set a.current = false where a.current = true")
    int clearCurrent();
}
