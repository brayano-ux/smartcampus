package com.smartcampus.email;

/** Modèles d'e-mails (fichiers HTML dans {@code templates/email/}). */
public enum EmailTemplate {
    WELCOME("welcome.html", "Bienvenue sur SmartCampus"),
    LOGIN_ALERT("login-alert.html", "Nouvelle connexion à votre compte SmartCampus"),
    ACCOUNT_CREATED("account-created.html", "Votre compte SmartCampus a été créé"),
    ENROLLMENT_VALIDATED("enrollment-validated.html", "Votre inscription est validée");

    private final String file;
    private final String subject;

    EmailTemplate(String file, String subject) {
        this.file = file;
        this.subject = subject;
    }

    public String file() {
        return file;
    }

    public String subject() {
        return subject;
    }
}
