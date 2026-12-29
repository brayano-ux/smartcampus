package com.smartcampus.academic.level;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LevelRepository extends JpaRepository<Level, Long> {

    @Query("""
            select l from Level l join fetch l.program p
            where (:programId is null or p.id = :programId)
            order by p.name, l.yearOrder
            """)
    List<Level> search(@Param("programId") Long programId);

    @Query("select l from Level l join fetch l.program p order by p.name, l.yearOrder")
    List<Level> findAllWithProgram();

    @Query("select l from Level l join fetch l.program where l.id = :id")
    Optional<Level> findWithProgramById(@Param("id") Long id);

    boolean existsByProgramIdAndCodeIgnoreCase(Long programId, String code);

    boolean existsByProgramIdAndCodeIgnoreCaseAndIdNot(Long programId, String code, Long id);
}
