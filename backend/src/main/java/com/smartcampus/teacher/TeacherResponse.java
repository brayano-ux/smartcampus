package com.smartcampus.teacher;

public record TeacherResponse(
        Long id, Long userId, String staffNumber, String firstName, String lastName, String email, String phone,
        String grade, String specialty, Long departmentId, String departmentName) {

    public static TeacherResponse from(Teacher t) {
        var u = t.getUser();
        var d = t.getDepartment();
        return new TeacherResponse(t.getId(), u.getId(), t.getStaffNumber(), u.getFirstName(), u.getLastName(),
                u.getEmail(), u.getPhone(), t.getGrade(), t.getSpecialty(),
                d != null ? d.getId() : null, d != null ? d.getName() : null);
    }
}
