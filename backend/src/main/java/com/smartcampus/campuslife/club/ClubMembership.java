package com.smartcampus.campuslife.club;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Adhésion d'un étudiant à un club (clé composite club_id + student_id). */
@Entity
@Table(name = "club_membership")
@Getter
@Setter
@NoArgsConstructor
public class ClubMembership {

    @EmbeddedId
    private ClubMembershipId id;

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt = Instant.now();

    public ClubMembership(ClubMembershipId id) {
        this.id = id;
    }
}
