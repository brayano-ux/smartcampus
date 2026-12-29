package com.smartcampus.campuslife.club;

import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.student.StudentService;
import com.smartcampus.user.AppUser;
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
public class ClubService {

    private final ClubRepository clubRepository;
    private final ClubMembershipRepository membershipRepository;
    private final StudentRepository studentRepository;
    private final StudentService studentService;
    private final CurrentUserService currentUserService;

    public List<ClubResponse> list() {
        Map<Long, Long> counts = membershipRepository.countByClub().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        Set<Long> mine = myClubIds();
        return clubRepository.findAllByOrderByNameAsc().stream()
                .map(c -> ClubResponse.from(c, counts.getOrDefault(c.getId(), 0L), mine.contains(c.getId())))
                .toList();
    }

    public ClubResponse get(Long id) {
        return toResponse(require(id));
    }

    @Transactional
    public ClubResponse create(ClubRequest request) {
        if (clubRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("Le club « " + request.name() + " » existe déjà");
        }
        Club c = new Club();
        apply(c, request);
        clubRepository.saveAndFlush(c);
        return toResponse(c);
    }

    @Transactional
    public ClubResponse update(Long id, ClubRequest request) {
        Club c = require(id);
        if (clubRepository.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ConflictException("Le club « " + request.name() + " » existe déjà");
        }
        apply(c, request);
        return toResponse(c);
    }

    @Transactional
    public void delete(Long id) {
        clubRepository.delete(require(id));
    }

    @Transactional
    public ClubResponse join(Long clubId) {
        Club club = require(clubId);
        Student me = currentUserService.currentStudent();
        ClubMembershipId key = new ClubMembershipId(club.getId(), me.getId());
        if (!membershipRepository.existsById(key)) {
            membershipRepository.saveAndFlush(new ClubMembership(key));
        }
        return toResponse(club);
    }

    @Transactional
    public void leave(Long clubId) {
        Club club = require(clubId);
        Student me = currentUserService.currentStudent();
        membershipRepository.deleteById(new ClubMembershipId(club.getId(), me.getId()));
    }

    private ClubResponse toResponse(Club c) {
        return ClubResponse.from(c, membershipRepository.countByClubId(c.getId()), myClubIds().contains(c.getId()));
    }

    private Set<Long> myClubIds() {
        AppUser me = currentUserService.currentUser();
        return studentRepository.findByUserId(me.getId())
                .map(s -> (Set<Long>) new HashSet<>(membershipRepository.findClubIdsOfStudent(s.getId())))
                .orElse(Set.of());
    }

    private Club require(Long id) {
        return clubRepository.findById(id).orElseThrow(() -> NotFoundException.of("Club", id));
    }

    private void apply(Club c, ClubRequest r) {
        c.setName(r.name().trim());
        c.setDescription(r.description());
        c.setPresident(r.presidentId() != null ? studentService.require(r.presidentId()) : null);
    }
}
