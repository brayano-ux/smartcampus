package com.smartcampus.academic.course;

import java.math.BigDecimal;

public record CourseResponse(Long id, String code, String title, Integer credits, BigDecimal coefficient,
                             Integer hours, Integer semester, Long levelId, String levelName,
                             Long teacherId, String teacherName) {

    public static CourseResponse from(Course c) {
        var t = c.getTeacher();
        return new CourseResponse(c.getId(), c.getCode(), c.getTitle(), c.getCredits().intValue(), c.getCoefficient(),
                c.getHours().intValue(), c.getSemester().intValue(), c.getLevel().getId(), c.getLevel().getName(),
                t != null ? t.getId() : null, t != null ? t.getUser().getFullName() : null);
    }
}
