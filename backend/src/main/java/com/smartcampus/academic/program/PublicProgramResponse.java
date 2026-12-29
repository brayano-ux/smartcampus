package com.smartcampus.academic.program;

import java.util.List;

/** Catalogue public des filières (formulaire de pré-inscription). */
public record PublicProgramResponse(Long id, String code, String name, DegreeType degreeType, String departmentName,
                                    List<LevelItem> levels) {

    public record LevelItem(Long id, String code, String name) {
    }
}
