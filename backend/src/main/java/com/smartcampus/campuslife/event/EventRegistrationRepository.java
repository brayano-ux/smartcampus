package com.smartcampus.campuslife.event;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, EventRegistrationId> {

    @Query("select r.id.eventId, count(r) from EventRegistration r group by r.id.eventId")
    List<Object[]> countByEvent();

    @Query("select count(r) from EventRegistration r where r.id.eventId = :eventId")
    long countByEventId(@Param("eventId") Long eventId);

    @Query("select r.id.eventId from EventRegistration r where r.id.userId = :userId")
    List<Long> findEventIdsOfUser(@Param("userId") Long userId);
}
