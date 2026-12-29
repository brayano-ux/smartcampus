package com.smartcampus.security;

import com.smartcampus.common.exception.ApiException;
import com.smartcampus.common.exception.ForbiddenException;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.teacher.Teacher;
import com.smartcampus.teacher.TeacherRepository;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import com.smartcampus.user.UserRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Résout l'utilisateur applicatif correspondant au jeton (claim {@code sub} = keycloak_id).
 * Un utilisateur connu de Keycloak mais absent de la base est créé automatiquement à partir des claims.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    /** Ordre de priorité si le jeton porte plusieurs rôles. */
    private static final List<Role> ROLE_PRIORITY = List.of(Role.ADMIN, Role.SCOLARITE, Role.ENSEIGNANT, Role.ETUDIANT);

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;

    public Jwt jwt() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken token) {
            return token.getToken();
        }
        throw new ApiException(HttpStatus.UNAUTHORIZED, "Non authentifié", "Un jeton d'accès valide est requis.");
    }

    /** Utilisateur courant (créé à la volée si besoin) ; 403 s'il est désactivé. */
    @Transactional
    public AppUser currentUser() {
        Jwt jwt = jwt();
        UUID keycloakId = UUID.fromString(jwt.getSubject());
        AppUser user = userRepository.findByKeycloakId(keycloakId).orElseGet(() -> provision(jwt, keycloakId));
        if (!user.isActive()) {
            throw new ForbiddenException("Votre compte est désactivé. Contactez l'administration.");
        }
        return user;
    }

    public Long currentUserId() {
        return currentUser().getId();
    }

    public boolean hasRole(Role role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals(role.authority()));
    }

    /** Profil étudiant de l'utilisateur courant ; 403 s'il n'en a pas. */
    @Transactional
    public Student currentStudent() {
        AppUser user = currentUser();
        return studentRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ForbiddenException("Aucun dossier étudiant n'est associé à votre compte."));
    }

    @Transactional
    public Optional<Teacher> currentTeacherIfAny() {
        return teacherRepository.findByUserId(currentUser().getId());
    }

    /** Profil enseignant de l'utilisateur courant ; 403 s'il n'en a pas. */
    @Transactional
    public Teacher currentTeacher() {
        return currentTeacherIfAny()
                .orElseThrow(() -> new ForbiddenException("Aucun profil enseignant n'est associé à votre compte."));
    }

    private AppUser provision(Jwt jwt, UUID keycloakId) {
        Role role = resolveRole(KeycloakJwtAuthenticationConverter.realmRoles(jwt));
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            email = Optional.ofNullable(jwt.getClaimAsString("preferred_username")).orElse(keycloakId + "@unknown");
        }
        // Compte existant (ex. recréé dans Keycloak) : on rattache le nouvel identifiant
        Optional<AppUser> byEmail = userRepository.findByEmailIgnoreCase(email);
        if (byEmail.isPresent()) {
            AppUser existing = byEmail.get();
            log.warn("Rattachement de l'utilisateur {} au nouvel identifiant Keycloak {}", existing.getId(), keycloakId);
            existing.setKeycloakId(keycloakId);
            return existing;
        }
        AppUser user = new AppUser();
        user.setKeycloakId(keycloakId);
        user.setEmail(email.toLowerCase());
        user.setFirstName(defaultIfBlank(jwt.getClaimAsString("given_name"), "Utilisateur"));
        user.setLastName(defaultIfBlank(jwt.getClaimAsString("family_name"), "SmartCampus"));
        user.setRole(role);
        user = userRepository.saveAndFlush(user);
        if (role == Role.ETUDIANT) {
            Student student = new Student();
            student.setUser(user);
            studentRepository.save(student);
        }
        log.info("Utilisateur {} ({}) provisionné depuis Keycloak", user.getEmail(), role);
        return user;
    }

    static Role resolveRole(List<String> realmRoles) {
        return ROLE_PRIORITY.stream()
                .filter(r -> realmRoles.contains(r.name()))
                .findFirst()
                .orElseThrow(() -> new ForbiddenException("Aucun rôle SmartCampus n'est attribué à votre compte."));
    }

    private static String defaultIfBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
