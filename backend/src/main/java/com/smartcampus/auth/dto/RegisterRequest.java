package com.smartcampus.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Pré-inscription en ligne d'un futur étudiant. */
public record RegisterRequest(
        @NotBlank @Size(max = 80) String firstName,
        @NotBlank @Size(max = 80) String lastName,
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank @Size(min = 8, max = 128)
        @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$",
                message = "au moins 8 caractères dont 1 majuscule, 1 minuscule, 1 chiffre et 1 caractère spécial")
        String password,
        @Size(max = 30) @Pattern(regexp = "^$|^\\+?[0-9 ]{6,20}$", message = "numéro de téléphone invalide") String phone,
        @Past LocalDate birthDate,
        @Size(max = 100) String birthPlace,
        @Pattern(regexp = "^[MF]$", message = "doit valoir M ou F") String gender,
        @Size(max = 255) String address,
        @NotNull Long levelId) {
}
