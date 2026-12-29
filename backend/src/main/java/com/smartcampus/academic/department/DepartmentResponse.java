package com.smartcampus.academic.department;

public record DepartmentResponse(Long id, String code, String name, String description,
                                 Long headTeacherId, String headTeacherName) {

    public static DepartmentResponse from(Department d) {
        var head = d.getHeadTeacher();
        return new DepartmentResponse(d.getId(), d.getCode(), d.getName(), d.getDescription(),
                head != null ? head.getId() : null, head != null ? head.getUser().getFullName() : null);
    }
}
