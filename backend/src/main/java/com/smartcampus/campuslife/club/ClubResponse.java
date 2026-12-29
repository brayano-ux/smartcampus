package com.smartcampus.campuslife.club;

import java.time.Instant;

public record ClubResponse(Long id, String name, String description, Long presidentId, String presidentName,
                           long memberCount, boolean member, Instant createdAt) {

    public static ClubResponse from(Club c, long memberCount, boolean member) {
        var p = c.getPresident();
        return new ClubResponse(c.getId(), c.getName(), c.getDescription(), p != null ? p.getId() : null,
                p != null ? p.getUser().getFullName() : null, memberCount, member, c.getCreatedAt());
    }
}
