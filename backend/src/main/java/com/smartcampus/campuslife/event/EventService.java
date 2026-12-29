package com.smartcampus.campuslife.event;

import com.smartcampus.campuslife.club.ClubRepository;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.security.CurrentUserService;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EventService {

    private final CampusEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final ClubRepository clubRepository;
    private final CurrentUserService currentUserService;

    public List<EventResponse> list(boolean upcoming) {
        Map<Long, Long> counts = registrationRepository.countByEvent().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        Set<Long> mine = new HashSet<>(registrationRepository.findEventIdsOfUser(currentUserService.currentUserId()));
        return (upcoming ? eventRepository.findUpcoming(Instant.now()) : eventRepository.findAllOrdered()).stream()
                .map(e -> EventResponse.from(e, counts.getOrDefault(e.getId(), 0L), mine.contains(e.getId())))
                .toList();
    }

    public EventResponse get(Long id) {
        return toResponse(require(id));
    }

    @Transactional
    public EventResponse create(EventRequest request) {
        CampusEvent e = new CampusEvent();
        e.setOrganizer(currentUserService.currentUser());
        apply(e, request);
        eventRepository.saveAndFlush(e);
        return toResponse(e);
    }

    @Transactional
    public EventResponse update(Long id, EventRequest request) {
        CampusEvent e = require(id);
        if (request.capacity() != null && registrationRepository.countByEventId(id) > request.capacity()) {
            throw new ConflictException("La capacité ne peut pas être inférieure au nombre d'inscrits");
        }
        apply(e, request);
        return toResponse(e);
    }

    @Transactional
    public void delete(Long id) {
        eventRepository.delete(require(id));
    }

    /** Inscription de l'utilisateur courant ; 409 si l'événement est complet ou terminé. */
    @Transactional
    public EventResponse register(Long id) {
        CampusEvent e = eventRepository.lockById(id).orElseThrow(() -> NotFoundException.of("Événement", id));
        Long userId = currentUserService.currentUserId();
        EventRegistrationId key = new EventRegistrationId(e.getId(), userId);
        if (!registrationRepository.existsById(key)) {
            if (!e.getEndAt().isAfter(Instant.now())) {
                throw new ConflictException("Événement terminé", "Les inscriptions à cet événement sont closes");
            }
            if (e.getCapacity() != null && registrationRepository.countByEventId(id) >= e.getCapacity()) {
                throw new ConflictException("Événement complet", "Il ne reste plus de place pour cet événement");
            }
            registrationRepository.saveAndFlush(new EventRegistration(key));
        }
        return toResponse(require(id));
    }

    @Transactional
    public void unregister(Long id) {
        require(id);
        registrationRepository.deleteById(new EventRegistrationId(id, currentUserService.currentUserId()));
    }

    private EventResponse toResponse(CampusEvent e) {
        Long userId = currentUserService.currentUserId();
        return EventResponse.from(e, registrationRepository.countByEventId(e.getId()),
                registrationRepository.existsById(new EventRegistrationId(e.getId(), userId)));
    }

    private CampusEvent require(Long id) {
        return eventRepository.findDetailedById(id).orElseThrow(() -> NotFoundException.of("Événement", id));
    }

    private void apply(CampusEvent e, EventRequest r) {
        e.setTitle(r.title().trim());
        e.setDescription(r.description());
        e.setLocation(r.location());
        e.setStartAt(r.startAt());
        e.setEndAt(r.endAt());
        e.setCapacity(r.capacity());
        e.setClub(r.clubId() != null ? clubRepository.findById(r.clubId())
                .orElseThrow(() -> NotFoundException.of("Club", r.clubId())) : null);
    }
}
