package com.smartcampus.email;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EmailLogRepository extends JpaRepository<EmailLog, Long> {

    long countByStatus(EmailStatus status);
}
