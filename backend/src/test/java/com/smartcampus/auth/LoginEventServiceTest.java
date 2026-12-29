package com.smartcampus.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.smartcampus.email.EmailService;
import com.smartcampus.user.AppUser;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.jwt.Jwt;

@ExtendWith(MockitoExtension.class)
class LoginEventServiceTest {

    @Mock
    private LoginEventRepository repository;
    @Mock
    private EmailService emailService;
    @InjectMocks
    private LoginEventService service;

    private AppUser user;

    @BeforeEach
    void setUp() {
        user = new AppUser();
        user.setId(4L);
        user.setEmail("etudiant@smartcampus.local");
        user.setFirstName("Eric");
    }

    private static Jwt jwt(Map<String, Object> claims) {
        Jwt.Builder b = Jwt.withTokenValue("token").header("alg", "RS256").subject("44444444-4444-4444-4444-444444444444")
                .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(900));
        claims.forEach(b::claim);
        return b.build();
    }

    @Test
    void newSessionIsRecordedAndEmailed() {
        when(repository.existsBySessionId("sid-1")).thenReturn(false);

        boolean created = service.record(user, jwt(Map.of("sid", "sid-1")), "41.202.1.1", "Firefox");

        assertThat(created).isTrue();
        ArgumentCaptor<LoginEvent> saved = ArgumentCaptor.forClass(LoginEvent.class);
        verify(repository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getSessionId()).isEqualTo("sid-1");
        assertThat(saved.getValue().getIpAddress()).isEqualTo("41.202.1.1");
        verify(emailService).sendLoginAlert(eq("etudiant@smartcampus.local"), eq("Eric"), any(), eq("41.202.1.1"),
                eq("Firefox"));
    }

    @Test
    void knownSessionIsIgnored() {
        when(repository.existsBySessionId("sid-1")).thenReturn(true);

        assertThat(service.record(user, jwt(Map.of("sid", "sid-1")), "1.1.1.1", "UA")).isFalse();

        verify(repository, never()).saveAndFlush(any());
        verify(emailService, never()).sendLoginAlert(anyString(), anyString(), any(), anyString(), anyString());
    }

    @Test
    void concurrentDuplicateIsIgnored() {
        when(repository.existsBySessionId("sid-2")).thenReturn(false);
        when(repository.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("duplicate"));

        assertThat(service.record(user, jwt(Map.of("sid", "sid-2")), "1.1.1.1", "UA")).isFalse();
        verify(emailService, never()).sendLoginAlert(anyString(), anyString(), any(), anyString(), anyString());
    }

    @Test
    void sessionIdFallsBackToSessionStateThenJti() {
        assertThat(LoginEventService.resolveSessionId(jwt(Map.of("session_state", "ss-1", "jti", "j-1"))))
                .isEqualTo("ss-1");
        assertThat(LoginEventService.resolveSessionId(jwt(Map.of("jti", "j-1")))).isEqualTo("j-1");
        assertThat(LoginEventService.resolveSessionId(jwt(Map.of("sid", "s", "jti", "j")))).isEqualTo("s");
    }

    @Test
    void longUserAgentIsTruncated() {
        when(repository.existsBySessionId("sid-3")).thenReturn(false);
        service.record(user, jwt(Map.of("sid", "sid-3")), "1.1.1.1", "x".repeat(1000));
        ArgumentCaptor<LoginEvent> saved = ArgumentCaptor.forClass(LoginEvent.class);
        verify(repository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getUserAgent()).hasSize(LoginEventService.MAX_USER_AGENT);
    }
}
