package com.smartcampus.common;

/** Petits utilitaires de chaînes. */
public final class Strings {

    private Strings() {
    }

    public static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    /** Valeur nettoyée ou {@code null} si vide. */
    public static String trimToNull(String s) {
        return hasText(s) ? s.trim() : null;
    }

    /** Motif LIKE insensible à la casse pour une recherche, ou {@code null}. */
    public static String likePattern(String search) {
        return hasText(search) ? "%" + search.trim().toLowerCase() + "%" : null;
    }
}
