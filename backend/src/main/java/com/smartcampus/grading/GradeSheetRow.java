package com.smartcampus.grading;

import java.math.BigDecimal;

/** Ligne de la grille de saisie : un étudiant inscrit et sa note éventuelle. */
public record GradeSheetRow(Long studentId, String matricule, String studentName, BigDecimal value, String comment) {
}
