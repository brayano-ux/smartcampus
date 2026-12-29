package com.smartcampus.campuslife.event;

import java.time.Instant;

public record EventResponse(Long id, String title, String description, String location, Instant startAt,
                            Instant endAt, Integer capacity, Long clubId, String clubName, String organizerName,
                            long registeredCount, boolean registered) {

    public static EventResponse from(CampusEvent e, long registeredCount, boolean registered) {
        return new EventResponse(e.getId(), e.getTitle(), e.getDescription(), e.getLocation(), e.getStartAt(),
                e.getEndAt(), e.getCapacity(), e.getClub() != null ? e.getClub().getId() : null,
                e.getClub() != null ? e.getClub().getName() : null,
                e.getOrganizer() != null ? e.getOrganizer().getFullName() : null, registeredCount, registered);
    }
}
