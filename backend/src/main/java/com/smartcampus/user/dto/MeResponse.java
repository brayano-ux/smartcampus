package com.smartcampus.user.dto;

import com.smartcampus.user.Role;
import java.util.UUID;

public record MeResponse(
        Long id, UUID keycloakId, String email, String firstName, String lastName, String phone,
        Role role, boolean active, Long studentId, String matricule, Long teacherId) {
}
