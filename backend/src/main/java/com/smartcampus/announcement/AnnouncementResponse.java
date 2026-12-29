package com.smartcampus.announcement;

import java.time.Instant;

public record AnnouncementResponse(Long id, String title, String content, Audience audience, boolean pinned,
                                   String authorName, Instant publishedAt, Instant expiresAt) {

    public static AnnouncementResponse from(Announcement a) {
        return new AnnouncementResponse(a.getId(), a.getTitle(), a.getContent(), a.getAudience(), a.isPinned(),
                a.getAuthor() != null ? a.getAuthor().getFullName() : null, a.getPublishedAt(), a.getExpiresAt());
    }
}
