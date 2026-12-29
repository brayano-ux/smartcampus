package com.smartcampus.finance;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TuitionFeeRepository extends JpaRepository<TuitionFee, Long> {

    @Query("""
            select f from TuitionFee f join fetch f.academicYear y join fetch f.level l join fetch l.program
            where (:yearId is null or y.id = :yearId) and (:levelId is null or l.id = :levelId)
            order by y.startDate desc, l.id, f.label
            """)
    List<TuitionFee> search(@Param("yearId") Long yearId, @Param("levelId") Long levelId);

    @Query("""
            select f from TuitionFee f join fetch f.academicYear join fetch f.level l join fetch l.program
            where f.id = :id
            """)
    Optional<TuitionFee> findDetailedById(@Param("id") Long id);
}
