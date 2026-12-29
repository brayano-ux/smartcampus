package com.smartcampus.user.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.smartcampus.user.Role;
import java.time.Instant;
import java.util.UUID;

/**
 * Vue d'un compte utilisateur. {@code invitationEmailSent} n'est renseigné qu'à la création : il indique si
 * Keycloak a pu envoyer l'e-mail « définir le mot de passe » (faux si le SMTP n'est pas configuré).
 */
public record UserResponse(
        Long id, UUID keycloakId, String email, String firstName, String lastName, String phone,
        Role role, boolean active, Long studentId, String matricule, Long teacherId, Instant createdAt,
        @JsonInclude(JsonInclude.Include.NON_NULL) Boolean invitationEmailSent) {

    public UserResponse withInvitationEmailSent(boolean sent) {
        return new UserResponse(id, keycloakId, email, firstName, lastName, phone, role, active,
                studentId, matricule, teacherId, createdAt, sent);
    }
}
