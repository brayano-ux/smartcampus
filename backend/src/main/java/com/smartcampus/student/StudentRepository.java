package com.smartcampus.student;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByUserId(Long userId);

    List<Student> findByUserIdIn(Collection<Long> userIds);

    @Query("select s from Student s join fetch s.user where s.id = :id")
    Optional<Student> findDetailedById(@Param("id") Long id);

    @EntityGraph(attributePaths = "user")
    @Query(value = """
            select s from Student s join s.user u
            where (:pattern is null
                   or lower(u.firstName) like :pattern or lower(u.lastName) like :pattern
                   or lower(u.email) like :pattern or lower(s.matricule) like :pattern)
              and (:levelId is null or exists (
                   select 1 from Enrollment e
                   where e.student = s and e.level.id = :levelId and e.academicYear.id = :yearId))
            """,
            countQuery = """
            select count(s) from Student s join s.user u
            where (:pattern is null
                   or lower(u.firstName) like :pattern or lower(u.lastName) like :pattern
                   or lower(u.email) like :pattern or lower(s.matricule) like :pattern)
              and (:levelId is null or exists (
                   select 1 from Enrollment e
                   where e.student = s and e.level.id = :levelId and e.academicYear.id = :yearId))
            """)
    Page<Student> search(@Param("pattern") String pattern, @Param("levelId") Long levelId,
                         @Param("yearId") Long yearId, Pageable pageable);

    @Query("select max(s.matricule) from Student s where s.matricule like :prefix")
    String findMaxMatriculeLike(@Param("prefix") String prefix);
}
