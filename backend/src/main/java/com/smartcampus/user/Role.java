package com.smartcampus.user;

/** Rôles applicatifs (realm roles Keycloak), du plus privilégié au moins privilégié. */
public enum Role {
    ADMIN, SCOLARITE, ENSEIGNANT, ETUDIANT;

    public String authority() {
        return "ROLE_" + name();
    }
}
