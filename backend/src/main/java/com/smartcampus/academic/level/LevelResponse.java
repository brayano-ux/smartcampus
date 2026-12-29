package com.smartcampus.academic.level;

public record LevelResponse(Long id, String code, String name, Integer yearOrder, Long programId, String programName) {

    public static LevelResponse from(Level l) {
        return new LevelResponse(l.getId(), l.getCode(), l.getName(), l.getYearOrder().intValue(),
                l.getProgram().getId(), l.getProgram().getName());
    }
}
