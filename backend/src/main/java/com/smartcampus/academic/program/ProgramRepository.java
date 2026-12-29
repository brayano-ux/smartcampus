package com.smartcampus.academic.program;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProgramRepository extends JpaRepository<Program, Long> {

    @Query("""
            select p from Program p join fetch p.department d
            where (:departmentId is null or d.id = :departmentId)
            order by p.name
            """)
    List<Program> search(@Param("departmentId") Long departmentId);

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);
}
