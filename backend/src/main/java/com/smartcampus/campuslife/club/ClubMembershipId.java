package com.smartcampus.campuslife.club;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Embeddable
@Getter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class ClubMembershipId implements Serializable {

    @Column(name = "club_id", nullable = false)
    private Long clubId;

    @Column(name = "student_id", nullable = false)
    private Long studentId;
}
