package com.smartcampus.user.dto;

import com.smartcampus.user.Role;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Création d'un compte par l'administrateur (enseignant, scolarité, admin). */
public record CreateUserRequest(
        @NotBlank @Size(max = 80) String firstName,
        @NotBlank @Size(max = 80) String lastName,
        @NotBlank @Email @Size(max = 150) String email,
        @Size(max = 30) @Pattern(regexp = "^$|^\\+?[0-9 ]{6,20}$", message = "numéro de téléphone invalide") String phone,
        @NotNull Role role,
        @Size(max = 30) String staffNumber,
        @Size(max = 60) String grade,
        @Size(max = 120) String specialty,
        Long departmentId) {

    @AssertTrue(message = "le rôle ETUDIANT passe par la pré-inscription")
    public boolean isRoleAllowed() {
        return role != Role.ETUDIANT;
    }

    @AssertTrue(message = "le matricule enseignant (staffNumber) est obligatoire pour un ENSEIGNANT")
    public boolean isTeacherFieldsValid() {
        return role != Role.ENSEIGNANT || (staffNumber != null && !staffNumber.isBlank());
    }
}
