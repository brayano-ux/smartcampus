package com.smartcampus.academic.program;

public record ProgramResponse(Long id, String code, String name, DegreeType degreeType, Integer durationYears,
                              Long departmentId, String departmentName) {

    public static ProgramResponse from(Program p) {
        return new ProgramResponse(p.getId(), p.getCode(), p.getName(), p.getDegreeType(),
                p.getDurationYears().intValue(), p.getDepartment().getId(), p.getDepartment().getName());
    }
}
