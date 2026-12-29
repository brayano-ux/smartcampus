package com.smartcampus.campuslife.club;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClubMembershipRepository extends JpaRepository<ClubMembership, ClubMembershipId> {

    @Query("select m.id.clubId, count(m) from ClubMembership m group by m.id.clubId")
    List<Object[]> countByClub();

    @Query("select m.id.clubId from ClubMembership m where m.id.studentId = :studentId")
    List<Long> findClubIdsOfStudent(@Param("studentId") Long studentId);

    @Query("select count(m) from ClubMembership m where m.id.clubId = :clubId")
    long countByClubId(@Param("clubId") Long clubId);
}
