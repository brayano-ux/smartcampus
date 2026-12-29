package com.smartcampus.schedule;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.Collection;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;

/** Règle métier : une salle ou un enseignant ne peut pas être sur deux créneaux qui se chevauchent. */
public final class ScheduleConflictChecker {

    private ScheduleConflictChecker() {
    }

    /** Vue minimale d'un créneau pour la détection de conflits. */
    public record Slot(Long id, int dayOfWeek, LocalTime start, LocalTime end,
                       Long roomId, String roomCode, Long teacherId, String teacherName) {
    }

    /** Deux intervalles [début, fin[ se chevauchent. Des créneaux bout à bout ne sont pas en conflit. */
    public static boolean overlaps(LocalTime start1, LocalTime end1, LocalTime start2, LocalTime end2) {
        return start1.isBefore(end2) && start2.isBefore(end1);
    }

    /** @return le message du premier conflit trouvé (salle d'abord, puis enseignant). */
    public static Optional<String> findConflict(Slot candidate, Collection<Slot> existing) {
        for (Slot other : existing) {
            if (isSame(candidate, other) || other.dayOfWeek() != candidate.dayOfWeek()
                    || !overlaps(candidate.start(), candidate.end(), other.start(), other.end())) {
                continue;
            }
            if (Objects.equals(candidate.roomId(), other.roomId())) {
                return Optional.of("La salle " + other.roomCode() + " est déjà occupée le " + dayName(other.dayOfWeek())
                        + " de " + other.start() + " à " + other.end());
            }
        }
        if (candidate.teacherId() == null) {
            return Optional.empty();
        }
        for (Slot other : existing) {
            if (isSame(candidate, other) || other.dayOfWeek() != candidate.dayOfWeek()
                    || !overlaps(candidate.start(), candidate.end(), other.start(), other.end())) {
                continue;
            }
            if (candidate.teacherId().equals(other.teacherId())) {
                return Optional.of("L'enseignant " + other.teacherName() + " a déjà un cours le "
                        + dayName(other.dayOfWeek()) + " de " + other.start() + " à " + other.end());
            }
        }
        return Optional.empty();
    }

    public static String dayName(int dayOfWeek) {
        return DayOfWeek.of(dayOfWeek).getDisplayName(TextStyle.FULL, Locale.FRENCH);
    }

    private static boolean isSame(Slot a, Slot b) {
        return a.id() != null && a.id().equals(b.id());
    }
}
