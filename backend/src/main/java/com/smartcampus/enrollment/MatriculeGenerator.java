package com.smartcampus.enrollment;

import com.smartcampus.common.exception.ConflictException;

/** Génère les matricules {@code SC{année de début}{numéro sur 4 chiffres}}, ex. {@code SC20260042}. */
public final class MatriculeGenerator {

    private static final int DIGITS = 4;
    private static final int MAX = 9999;

    private MatriculeGenerator() {
    }

    public static String prefix(int startYear) {
        return "SC" + startYear;
    }

    /** Motif SQL LIKE ne retenant que les matricules au format exact de l'année. */
    public static String likePattern(int startYear) {
        return prefix(startYear) + "_".repeat(DIGITS);
    }

    /**
     * @param startYear  année de début de l'année académique
     * @param currentMax plus grand matricule existant pour cette année (ou {@code null})
     */
    public static String next(int startYear, String currentMax) {
        String prefix = prefix(startYear);
        int last = 0;
        if (currentMax != null && currentMax.startsWith(prefix) && currentMax.length() == prefix.length() + DIGITS) {
            try {
                last = Integer.parseInt(currentMax.substring(prefix.length()));
            } catch (NumberFormatException ignored) {
                last = 0;
            }
        }
        if (last >= MAX) {
            throw new ConflictException("Plus aucun matricule disponible pour l'année " + startYear);
        }
        return prefix + String.format("%0" + DIGITS + "d", last + 1);
    }
}
