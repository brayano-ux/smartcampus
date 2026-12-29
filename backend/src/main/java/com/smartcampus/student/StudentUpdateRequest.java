package com.smartcampus.student;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record StudentUpdateRequest(
        @NotBlank @Size(max = 80) String firstName,
        @NotBlank @Size(max = 80) String lastName,
        @Size(max = 30) @Pattern(regexp = "^$|^\\+?[0-9 ]{6,20}$", message = "numéro de téléphone invalide") String phone,
        @Past LocalDate birthDate,
        @Size(max = 100) String birthPlace,
        @Pattern(regexp = "^[MF]$", message = "doit valoir M ou F") String gender,
        @Size(max = 255) String address,
        @Size(max = 150) String guardianName,
        @Size(max = 30) String guardianPhone) {
}
