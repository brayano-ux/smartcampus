package com.smartcampus.auth;

import com.smartcampus.academic.academicyear.AcademicYear;
import com.smartcampus.academic.academicyear.AcademicYearService;
import com.smartcampus.academic.level.Level;
import com.smartcampus.academic.level.LevelService;
import com.smartcampus.auth.dto.RegisterRequest;
import com.smartcampus.auth.dto.RegisterResponse;
import com.smartcampus.auth.keycloak.KeycloakAdminClient;
import com.smartcampus.common.Strings;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.email.EmailService;
import com.smartcampus.enrollment.Enrollment;
import com.smartcampus.enrollment.EnrollmentRepository;
import com.smartcampus.enrollment.EnrollmentStatus;
import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import com.smartcampus.user.UserRepository;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Pré-inscription : compte Keycloak (rôle ETUDIANT) puis profil + dossier « PENDING » en base.
 * Si l'écriture en base échoue, le compte Keycloak est supprimé (compensation).
 */
@Slf4j
@Service
public class RegistrationService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LevelService levelService;
    private final AcademicYearService academicYearService;
    private final KeycloakAdminClient keycloak;
    private final EmailService emailService;
    private final TransactionTemplate transactionTemplate;

    public RegistrationService(UserRepository userRepository, StudentRepository studentRepository,
                               EnrollmentRepository enrollmentRepository, LevelService levelService,
                               AcademicYearService academicYearService, KeycloakAdminClient keycloak,
                               EmailService emailService, PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.levelService = levelService;
        this.academicYearService = academicYearService;
        this.keycloak = keycloak;
        this.emailService = emailService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public RegisterResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Compte existant", "Un compte existe déjà avec l'adresse « " + email + " »");
        }
        // vérifications préalables (404 si niveau ou année courante absents) avant de toucher à Keycloak
        Level level = levelService.require(request.levelId());
        AcademicYear year = academicYearService.current();
        String levelLabel = level.getDisplayName();

        UUID keycloakId = keycloak.createUser(email, request.firstName().trim(), request.lastName().trim(),
                request.password());
        AppUser user;
        try {
            keycloak.assignRealmRole(keycloakId, Role.ETUDIANT);
            user = transactionTemplate.execute(status -> persist(request, email, keycloakId, level.getId(), year.getId()));
        } catch (RuntimeException e) {
            log.warn("Pré-inscription de {} annulée, suppression du compte Keycloak {}", email, keycloakId);
            keycloak.deleteUserQuietly(keycloakId);
            throw e;
        }
        emailService.sendWelcome(email, user.getFirstName(), levelLabel);
        return new RegisterResponse(user.getId(), email);
    }

    private AppUser persist(RegisterRequest r, String email, UUID keycloakId, Long levelId, Long yearId) {
        AppUser user = new AppUser();
        user.setKeycloakId(keycloakId);
        user.setEmail(email);
        user.setFirstName(r.firstName().trim());
        user.setLastName(r.lastName().trim());
        user.setPhone(Strings.trimToNull(r.phone()));
        user.setRole(Role.ETUDIANT);
        user = userRepository.save(user);

        Student student = new Student();
        student.setUser(user);
        student.setBirthDate(r.birthDate());
        student.setBirthPlace(Strings.trimToNull(r.birthPlace()));
        student.setGender(Strings.trimToNull(r.gender()));
        student.setAddress(Strings.trimToNull(r.address()));
        student = studentRepository.save(student);

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setLevel(levelService.require(levelId));
        enrollment.setAcademicYear(academicYearService.require(yearId));
        enrollment.setStatus(EnrollmentStatus.PENDING);
        enrollmentRepository.save(enrollment);
        return user;
    }
}
