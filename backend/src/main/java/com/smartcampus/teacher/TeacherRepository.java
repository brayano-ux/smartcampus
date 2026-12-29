package com.smartcampus.teacher;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeacherRepository extends JpaRepository<Teacher, Long> {

    Optional<Teacher> findByUserId(Long userId);

    List<Teacher> findByUserIdIn(Collection<Long> userIds);

    boolean existsByStaffNumberIgnoreCase(String staffNumber);

    @Query("""
            select t from Teacher t join fetch t.user u left join fetch t.department d
            where (:departmentId is null or d.id = :departmentId)
            order by u.lastName, u.firstName
            """)
    List<Teacher> search(@Param("departmentId") Long departmentId);

    @Query("select t from Teacher t join fetch t.user left join fetch t.department where t.id = :id")
    Optional<Teacher> findDetailedById(@Param("id") Long id);
}
