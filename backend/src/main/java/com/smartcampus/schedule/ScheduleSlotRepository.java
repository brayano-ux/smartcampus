package com.smartcampus.schedule;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ScheduleSlotRepository extends JpaRepository<ScheduleSlot, Long> {

    @Query("""
            select s from ScheduleSlot s
              join fetch s.course c join fetch c.level l join fetch l.program
              left join fetch c.teacher t left join fetch t.user
              join fetch s.room r
            where s.academicYear.id = :yearId
              and (:levelId is null or l.id = :levelId)
              and (:teacherId is null or t.id = :teacherId)
              and (:roomId is null or r.id = :roomId)
            order by s.dayOfWeek, s.startTime
            """)
    List<ScheduleSlot> search(@Param("yearId") Long yearId, @Param("levelId") Long levelId,
                              @Param("teacherId") Long teacherId, @Param("roomId") Long roomId);

    @Query("""
            select s from ScheduleSlot s
              join fetch s.course c left join fetch c.teacher t left join fetch t.user
              join fetch s.room
            where s.academicYear.id = :yearId and s.dayOfWeek = :day
            """)
    List<ScheduleSlot> findByYearAndDay(@Param("yearId") Long yearId, @Param("day") Short day);

    @Query("""
            select s from ScheduleSlot s
              join fetch s.course c join fetch c.level l join fetch l.program
              left join fetch c.teacher t left join fetch t.user
              join fetch s.room join fetch s.academicYear
            where s.id = :id
            """)
    Optional<ScheduleSlot> findDetailedById(@Param("id") Long id);
}
