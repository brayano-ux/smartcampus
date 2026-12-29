package com.smartcampus.security;

/** Expressions SpEL réutilisées dans les {@code @PreAuthorize}. */
public final class Roles {

    public static final String ADMIN = "hasRole('ADMIN')";
    public static final String STAFF = "hasAnyRole('ADMIN','SCOLARITE')";
    public static final String SCOLARITE = "hasRole('SCOLARITE')";
    public static final String STAFF_OR_TEACHER = "hasAnyRole('ADMIN','SCOLARITE','ENSEIGNANT')";
    public static final String TEACHER_OR_SCOLARITE = "hasAnyRole('ENSEIGNANT','SCOLARITE')";
    public static final String TEACHER_OR_STAFF = STAFF_OR_TEACHER;
    public static final String TEACHER = "hasRole('ENSEIGNANT')";
    public static final String STUDENT = "hasRole('ETUDIANT')";
    public static final String AUTHENTICATED = "isAuthenticated()";

    private Roles() {
    }
}
