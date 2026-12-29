package com.smartcampus.notification;

import com.smartcampus.common.PageResponse;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.UserRepository;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    /** Crée une notification pour un utilisateur (dans la transaction de l'appelant). */
    @Transactional
    public void notify(Long userId, NotificationType type, String title, String message, String link) {
        notifyAll(List.of(userId), type, title, message, link);
    }

    @Transactional
    public void notifyAll(Collection<Long> userIds, NotificationType type, String title, String message, String link) {
        List<Notification> notifications = userIds.stream().distinct().map(id -> {
            Notification n = new Notification();
            n.setUser(userRepository.getReferenceById(id));
            n.setType(type);
            n.setTitle(truncate(title, 200));
            n.setMessage(truncate(message, 500));
            n.setLink(link);
            return n;
        }).toList();
        notificationRepository.saveAll(notifications);
    }

    public PageResponse<NotificationResponse> mine(Pageable pageable) {
        AppUser me = currentUserService.currentUser();
        return PageResponse.of(notificationRepository.findByUser(me.getId(), pageable), NotificationResponse::from);
    }

    public Map<String, Long> unreadCount() {
        return Map.of("count", notificationRepository.countByUserIdAndReadFalse(currentUserService.currentUserId()));
    }

    @Transactional
    public NotificationResponse markRead(Long id) {
        Notification n = notificationRepository.findByIdAndUserId(id, currentUserService.currentUserId())
                .orElseThrow(() -> NotFoundException.of("Notification", id));
        n.setRead(true);
        return NotificationResponse.from(n);
    }

    @Transactional
    public void markAllRead() {
        notificationRepository.markAllRead(currentUserService.currentUserId());
    }

    private static String truncate(String s, int max) {
        return s != null && s.length() > max ? s.substring(0, max - 1) + "…" : s;
    }
}
