package com.smartcampus.campuslife.event;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CampusEventRepository extends JpaRepository<CampusEvent, Long> {

    @EntityGraph(attributePaths = {"club", "organizer"})
    @Query("select e from CampusEvent e order by e.startAt desc")
    List<CampusEvent> findAllOrdered();

    @EntityGraph(attributePaths = {"club", "organizer"})
    @Query("select e from CampusEvent e where e.endAt >= :from order by e.startAt")
    List<CampusEvent> findUpcoming(@Param("from") Instant from);

    @EntityGraph(attributePaths = {"club", "organizer"})
    @Query("select e from CampusEvent e where e.id = :id")
    Optional<CampusEvent> findDetailedById(@Param("id") Long id);

    /** Verrou pour contrôler la capacité lors des inscriptions concurrentes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from CampusEvent e where e.id = :id")
    Optional<CampusEvent> lockById(@Param("id") Long id);
}
