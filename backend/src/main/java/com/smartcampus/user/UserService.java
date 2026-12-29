package com.smartcampus.user;

import com.smartcampus.academic.department.DepartmentService;
import com.smartcampus.auth.keycloak.KeycloakAdminClient;
import com.smartcampus.common.PageResponse;
import com.smartcampus.common.Strings;
import com.smartcampus.common.exception.BadRequestException;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.email.EmailService;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.teacher.Teacher;
import com.smartcampus.teacher.TeacherRepository;
import com.smartcampus.user.dto.CreateUserRequest;
import com.smartcampus.user.dto.MeResponse;
import com.smartcampus.user.dto.UpdateProfileRequest;
import com.smartcampus.user.dto.UserResponse;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;
    private final DepartmentService departmentService;
    private final KeycloakAdminClient keycloak;
    private final EmailService emailService;
    private final CurrentUserService currentUserService;
    private final UserMapper userMapper;
    private final TransactionTemplate transactionTemplate;

    public UserService(UserRepository userRepository, TeacherRepository teacherRepository,
                       DepartmentService departmentService, KeycloakAdminClient keycloak, EmailService emailService,
                       CurrentUserService currentUserService, UserMapper userMapper,
                       PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.teacherRepository = teacherRepository;
        this.departmentService = departmentService;
        this.keycloak = keycloak;
        this.emailService = emailService;
        this.currentUserService = currentUserService;
        this.userMapper = userMapper;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public PageResponse<UserResponse> search(Role role, String search, Pageable pageable) {
        Page<AppUser> page = userRepository.search(role, Strings.likePattern(search), pageable);
        return new PageResponse<>(userMapper.toResponses(page.getContent()), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages());
    }

    public UserResponse get(Long id) {
        return userMapper.toResponse(require(id));
    }

    public AppUser require(Long id) {
        return userRepository.findById(id).orElseThrow(() -> NotFoundException.of("Utilisateur", id));
    }

    /**
     * Crée le compte Keycloak (sans mot de passe), le rôle, le profil en base, puis déclenche l'e-mail
     * Keycloak « définir le mot de passe » et l'e-mail Brevo ACCOUNT_CREATED.
     */
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public UserResponse create(CreateUserRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Compte existant", "Un compte existe déjà avec l'adresse « " + email + " »");
        }
        if (request.role() == Role.ENSEIGNANT && teacherRepository.existsByStaffNumberIgnoreCase(request.staffNumber())) {
            throw new ConflictException("Le matricule enseignant « " + request.staffNumber() + " » existe déjà");
        }
        UUID keycloakId = keycloak.createUser(email, request.firstName().trim(), request.lastName().trim(), null);
        AppUser saved;
        try {
            keycloak.assignRealmRole(keycloakId, request.role());
            saved = transactionTemplate.execute(status -> persistNewUser(request, email, keycloakId));
        } catch (RuntimeException e) {
            keycloak.deleteUserQuietly(keycloakId);
            throw e;
        }
        boolean invitationSent = true;
        try {
            keycloak.sendUpdatePasswordEmail(keycloakId);
        } catch (RuntimeException e) {
            invitationSent = false;
            log.warn("E-mail Keycloak de définition du mot de passe non envoyé pour {} : {}", email, e.getMessage());
        }
        emailService.sendAccountCreated(email, saved.getFirstName(), roleLabel(request.role()));
        UserResponse response = transactionTemplate.execute(status -> userMapper.toResponse(require(saved.getId())));
        return response.withInvitationEmailSent(invitationSent);
    }

    private AppUser persistNewUser(CreateUserRequest request, String email, UUID keycloakId) {
        AppUser user = new AppUser();
        user.setKeycloakId(keycloakId);
        user.setEmail(email);
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPhone(Strings.trimToNull(request.phone()));
        user.setRole(request.role());
        user = userRepository.saveAndFlush(user);
        if (request.role() == Role.ENSEIGNANT) {
            Teacher teacher = new Teacher();
            teacher.setUser(user);
            teacher.setStaffNumber(request.staffNumber().trim().toUpperCase());
            teacher.setGrade(Strings.trimToNull(request.grade()));
            teacher.setSpecialty(Strings.trimToNull(request.specialty()));
            teacher.setDepartment(request.departmentId() != null
                    ? departmentService.require(request.departmentId()) : null);
            teacherRepository.saveAndFlush(teacher);
        }
        return user;
    }

    @Transactional
    public UserResponse update(Long id, UpdateProfileRequest request) {
        AppUser user = require(id);
        applyProfile(user, request);
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse setActive(Long id, boolean active) {
        AppUser user = require(id);
        if (!active && user.getId().equals(currentUserService.currentUserId())) {
            throw new BadRequestException("Vous ne pouvez pas désactiver votre propre compte");
        }
        if (user.isActive() != active) {
            user.setActive(active);
            keycloak.setEnabled(user.getKeycloakId(), active);
        }
        return userMapper.toResponse(user);
    }

    public MeResponse me() {
        return userMapper.toMe(currentUserService.currentUser());
    }

    @Transactional
    public MeResponse updateMe(UpdateProfileRequest request) {
        AppUser user = currentUserService.currentUser();
        applyProfile(user, request);
        return userMapper.toMe(user);
    }

    private static void applyProfile(AppUser user, UpdateProfileRequest request) {
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        user.setPhone(Strings.trimToNull(request.phone()));
    }

    static String roleLabel(Role role) {
        return switch (role) {
            case ADMIN -> "Administrateur";
            case SCOLARITE -> "Scolarité";
            case ENSEIGNANT -> "Enseignant";
            case ETUDIANT -> "Étudiant";
        };
    }
}
