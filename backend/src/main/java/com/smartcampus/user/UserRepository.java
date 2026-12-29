package com.smartcampus.user;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByKeycloakId(UUID keycloakId);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Query("""
            select u from AppUser u
            where (:role is null or u.role = :role)
              and (:pattern is null
                   or lower(u.email) like :pattern
                   or lower(u.firstName) like :pattern
                   or lower(u.lastName) like :pattern)
            """)
    Page<AppUser> search(@Param("role") Role role, @Param("pattern") String pattern, Pageable pageable);

    long countByActiveTrue();

    @Query("select u.role, count(u) from AppUser u group by u.role")
    List<Object[]> countByRole();

    @Query("select u from AppUser u where u.role = :role and u.active = true")
    List<AppUser> findActiveByRole(@Param("role") Role role);
}
