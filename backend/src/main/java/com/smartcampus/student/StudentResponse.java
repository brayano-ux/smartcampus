package com.smartcampus.student;

import java.time.LocalDate;

public record StudentResponse(
        Long id, Long userId, String matricule, String firstName, String lastName, String email, String phone,
        LocalDate birthDate, String birthPlace, String gender, String address,
        String guardianName, String guardianPhone, String currentLevel) {

    public static StudentResponse from(Student s, String currentLevel) {
        var u = s.getUser();
        return new StudentResponse(s.getId(), u.getId(), s.getMatricule(), u.getFirstName(), u.getLastName(),
                u.getEmail(), u.getPhone(), s.getBirthDate(), s.getBirthPlace(), s.getGender(), s.getAddress(),
                s.getGuardianName(), s.getGuardianPhone(), currentLevel);
    }
}
