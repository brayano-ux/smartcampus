package com.smartcampus.announcement;

import com.smartcampus.common.PageResponse;
import com.smartcampus.common.exception.ForbiddenException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnnouncementService {

    private final AnnouncementRepository repository;
    private final CurrentUserService currentUserService;

    public PageResponse<AnnouncementResponse> visible(Pageable pageable) {
        AppUser me = currentUserService.currentUser();
        // tri imposé : épinglées d'abord, puis les plus récentes
        Pageable unsorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
        return PageResponse.of(repository.findVisible(audiencesFor(me.getRole()), me.getId(), Instant.now(), unsorted),
                AnnouncementResponse::from);
    }

    public List<AnnouncementResponse> latest(AppUser user, int limit) {
        return repository.findVisible(audiencesFor(user.getRole()), user.getId(), Instant.now(),
                PageRequest.of(0, limit)).map(AnnouncementResponse::from).getContent();
    }

    public AnnouncementResponse get(Long id) {
        return AnnouncementResponse.from(require(id));
    }

    @Transactional
    public AnnouncementResponse create(AnnouncementRequest request) {
        Announcement a = new Announcement();
        a.setAuthor(currentUserService.currentUser());
        a.setPublishedAt(Instant.now());
        apply(a, request);
        return AnnouncementResponse.from(repository.save(a));
    }

    @Transactional
    public AnnouncementResponse update(Long id, AnnouncementRequest request) {
        Announcement a = require(id);
        assertAuthorOrAdmin(a);
        apply(a, request);
        return AnnouncementResponse.from(a);
    }

    @Transactional
    public void delete(Long id) {
        Announcement a = require(id);
        assertAuthorOrAdmin(a);
        repository.delete(a);
    }

    private Announcement require(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Annonce", id));
    }

    private void assertAuthorOrAdmin(Announcement a) {
        if (currentUserService.hasRole(Role.ADMIN)) {
            return;
        }
        AppUser me = currentUserService.currentUser();
        if (a.getAuthor() == null || !a.getAuthor().getId().equals(me.getId())) {
            throw new ForbiddenException("Seul l'auteur de l'annonce ou un administrateur peut la modifier.");
        }
    }

    private static void apply(Announcement a, AnnouncementRequest r) {
        a.setTitle(r.title().trim());
        a.setContent(r.content().trim());
        a.setAudience(r.audience() != null ? r.audience() : Audience.ALL);
        a.setPinned(Boolean.TRUE.equals(r.pinned()));
        a.setExpiresAt(r.expiresAt());
    }

    static List<Audience> audiencesFor(Role role) {
        return List.of(Audience.ALL, Audience.valueOf(role.name()));
    }
}
