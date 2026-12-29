package com.smartcampus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.smartcampus.absence.AbsenceService;
import com.smartcampus.academic.program.ProgramService;
import com.smartcampus.announcement.AnnouncementService;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.dashboard.DashboardResponse;
import com.smartcampus.dashboard.DashboardService;
import com.smartcampus.enrollment.EnrollmentService;
import com.smartcampus.grading.TranscriptResponse;
import com.smartcampus.grading.TranscriptService;
import com.smartcampus.schedule.ScheduleService;
import com.smartcampus.schedule.ScheduleSlotRequest;
import com.smartcampus.schedule.SessionType;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.student.StudentService;
import com.smartcampus.user.Role;
import com.smartcampus.user.UserService;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalTime;
import java.util.List;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/**
 * Démarre le contexte complet (profil dev) sur un PostgreSQL embarqué, sans Docker :
 * vérifie que Flyway applique V1 + V2 + R__demo_data et que Hibernate {@code validate} accepte
 * le mapping de toutes les entités, puis exerce les requêtes principales sur les données de démo.
 */
@SpringBootTest
@ActiveProfiles("dev")
class SmartCampusApplicationIT {

    private static final EmbeddedPostgres POSTGRES = start();

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Autowired
    private Flyway flyway;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private StudentRepository studentRepository;
    @Autowired
    private StudentService studentService;
    @Autowired
    private TranscriptService transcriptService;
    @Autowired
    private ScheduleService scheduleService;
    @Autowired
    private EnrollmentService enrollmentService;
    @Autowired
    private ProgramService programService;
    @Autowired
    private UserService userService;
    @Autowired
    private AbsenceService absenceService;
    @Autowired
    private AnnouncementService announcementService;
    @Autowired
    private DashboardService dashboardService;

    private static EmbeddedPostgres start() {
        try {
            return EmbeddedPostgres.builder().start();
        } catch (IOException e) {
            throw new IllegalStateException("PostgreSQL embarqué indisponible", e);
        }
    }

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> "postgres");
    }

    @AfterAll
    static void stop() throws IOException {
        POSTGRES.close();
    }

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    private static void authenticate(String keycloakId, Role role) {
        Jwt jwt = Jwt.withTokenValue("test").header("alg", "none").subject(keycloakId)
                .claim("sid", "it-" + keycloakId).issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60))
                .build();
        SecurityContextHolder.getContext().setAuthentication(
                new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority(role.authority()))));
    }

    @Test
    void flywayAppliesSchemaReferenceAndDemoData() {
        assertThat(flyway.info().applied()).extracting(MigrationInfo::getScript)
                .contains("V1__schema.sql", "V2__reference_data.sql", "R__demo_data.sql");
        assertThat(jdbc.queryForObject("select count(*) from academic_year where current", Long.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from app_user", Long.class)).isEqualTo(4);
        assertThat(jdbc.queryForObject("select count(*) from tuition_fee", Long.class)).isPositive();
    }

    @Test
    void transcriptOfDemoStudentMatchesBusinessRules() {
        Long studentId = studentRepository.findAll().getFirst().getId();
        TranscriptResponse t = transcriptService.forStudent(studentId, null);

        assertThat(t.matricule()).isEqualTo("SC20260001");
        assertThat(t.academicYearLabel()).isEqualTo("2026-2027");
        assertThat(t.courses()).hasSize(5);
        TranscriptResponse.CourseLine gl101 = t.courses().stream().filter(c -> c.code().equals("GL101")).findFirst()
                .orElseThrow();
        assertThat(gl101.average()).isEqualByComparingTo("12.75");
        assertThat(gl101.validated()).isTrue();
        assertThat(t.generalAverage()).isEqualByComparingTo("11.27");
        assertThat(t.creditsEarned()).isEqualTo(6);
        assertThat(t.creditsTotal()).isEqualTo(26);
    }

    @Test
    void listQueriesRunAgainstPostgres() {
        assertThat(programService.publicCatalog()).hasSize(4)
                .allSatisfy(p -> assertThat(p.levels()).isNotEmpty());
        assertThat(studentService.search(null, "mbarga", PageRequest.of(0, 20, Sort.by("lastName"))).content())
                .singleElement().satisfies(s -> assertThat(s.currentLevel()).isEqualTo("L1 - Licence Génie Logiciel"));
        assertThat(scheduleService.search(null, null, null, null)).hasSize(5);
        assertThat(enrollmentService.search(null, null, null, PageRequest.of(0, 10)).totalElements()).isEqualTo(1);
        assertThat(userService.search(null, null, PageRequest.of(0, 10)).totalElements()).isEqualTo(4);
    }

    @Test
    void scheduleConflictIsRejected() {
        Long courseId = jdbc.queryForObject("select id from course where code = 'GL103'", Long.class);
        Long amphiA = jdbc.queryForObject("select id from room where code = 'AMPHI-A'", Long.class);
        // AMPHI-A est occupé le lundi 08:00-10:00 par GL101
        ScheduleSlotRequest request = new ScheduleSlotRequest(courseId, amphiA, 1, LocalTime.of(9, 0),
                LocalTime.of(11, 0), SessionType.TD, null);
        assertThatThrownBy(() -> scheduleService.create(request))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("AMPHI-A");
    }

    @Test
    void roleScopedQueriesWorkForAuthenticatedUsers() {
        authenticate("11111111-1111-1111-1111-111111111111", Role.ADMIN);
        assertThat(absenceService.search(null, null, null, PageRequest.of(0, 10)).totalElements()).isZero();
        assertThat(announcementService.visible(PageRequest.of(0, 10)).content()).isNotEmpty();
        DashboardResponse admin = dashboardService.forCurrentUser();
        assertThat(admin.role()).isEqualTo(Role.ADMIN);
        assertThat(admin.cards()).isNotEmpty();

        authenticate("44444444-4444-4444-4444-444444444444", Role.ETUDIANT);
        DashboardResponse student = dashboardService.forCurrentUser();
        assertThat(student.role()).isEqualTo(Role.ETUDIANT);
        assertThat(student.cards()).anySatisfy(c -> {
            assertThat(c.key()).isEqualTo("average");
            assertThat(c.value()).isEqualTo("11.27");
        });
        assertThat(student.nextSlots()).isNotEmpty();

        authenticate("33333333-3333-3333-3333-333333333333", Role.ENSEIGNANT);
        assertThat(dashboardService.forCurrentUser().cards()).anySatisfy(c -> {
            assertThat(c.key()).isEqualTo("courses");
            assertThat(c.value()).isEqualTo("5");
        });
    }
}
