package com.smartcampus.announcement;

import java.time.Instant;
import java.util.Collection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    /** Annonces visibles : audience ALL ou rôle de l'utilisateur (ou dont il est l'auteur), non expirées. */
    @EntityGraph(attributePaths = "author")
    @Query(value = """
            select a from Announcement a
            where (a.audience in :audiences or a.author.id = :userId)
              and (a.expiresAt is null or a.expiresAt > :now)
            order by a.pinned desc, a.publishedAt desc, a.id desc
            """,
            countQuery = """
            select count(a) from Announcement a
            where (a.audience in :audiences or a.author.id = :userId)
              and (a.expiresAt is null or a.expiresAt > :now)
            """)
    Page<Announcement> findVisible(@Param("audiences") Collection<Audience> audiences, @Param("userId") Long userId,
                                   @Param("now") Instant now, Pageable pageable);
}
