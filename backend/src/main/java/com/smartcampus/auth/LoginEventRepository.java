package com.smartcampus.auth;

import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoginEventRepository extends JpaRepository<LoginEvent, Long> {

    boolean existsBySessionId(String sessionId);

    long countByLoggedAtAfter(Instant since);
}
