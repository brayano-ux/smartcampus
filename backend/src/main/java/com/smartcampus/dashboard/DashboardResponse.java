package com.smartcampus.dashboard;

import com.smartcampus.announcement.AnnouncementResponse;
import com.smartcampus.schedule.ScheduleSlotResponse;
import com.smartcampus.user.Role;
import java.util.List;

/** Tableau de bord : les cartes dépendent du rôle ; {@code icon} = nom d'icône Font Awesome (sans préfixe). */
public record DashboardResponse(Role role, List<Card> cards, List<ScheduleSlotResponse> nextSlots,
                                List<AnnouncementResponse> latestAnnouncements) {

    public record Card(String key, String label, String value, String icon) {
    }
}
