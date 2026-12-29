# Diagramme de cas d'utilisation — SmartCampus

> Rendu automatique sur GitHub. Dans VS Code : extension **Markdown Preview Mermaid Support** (`bierner.markdown-mermaid`).
> Légende : 🟥 Must · 🟧 Should. Les relations `«include»` / `«extend»` sont en pointillés.

```mermaid
flowchart LR
    %% ---------- Acteurs ----------
    V([👤 Visiteur])
    E([🎓 Étudiant])
    T([👨‍🏫 Enseignant])
    S([🗂️ Scolarité])
    A([🛡️ Administrateur])
    KC[[🔐 Keycloak]]
    BR[[✉️ Brevo]]

    subgraph SC["Système SmartCampus"]
        direction TB
        UC1(("🟥 Se pré-inscrire"))
        UC2(("🟥 S'authentifier"))
        UC3(("🟥 Recevoir un e-mail<br/>bienvenue / connexion"))
        UC4(("🟥 Gérer son profil"))
        UC5(("🟥 Consulter le tableau de bord"))
        UC6(("🟥 Consulter l'emploi du temps"))
        UC7(("🟥 Consulter ses notes<br/>et son relevé"))
        UC8(("🟥 Consulter ses absences"))
        UC9(("🟥 Lire les annonces"))
        UC10(("🟥 Gérer les évaluations"))
        UC11(("🟥 Saisir les notes"))
        UC12(("🟥 Faire l'appel"))
        UC13(("🟥 Publier une annonce"))
        UC14(("🟥 Valider / rejeter<br/>une inscription"))
        UC15(("🟥 Gérer la structure<br/>académique"))
        UC16(("🟥 Planifier l'emploi du temps"))
        UC17(("🟥 Justifier une absence"))
        UC18(("🟥 Gérer les utilisateurs"))
        UC19(("🟧 Enregistrer un paiement"))
        UC20(("🟧 Consulter sa situation<br/>financière"))
        UC21(("🟧 Déposer une réclamation"))
        UC22(("🟧 Traiter une réclamation"))
        UC23(("🟧 Demander un document"))
        UC24(("🟧 S'inscrire à un événement<br/>/ un club"))
        UC25(("🟧 Emprunter un livre"))
        UCX(("Détecter les conflits<br/>salle / enseignant"))
    end

    V --- UC1
    E --- UC2 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC20 & UC21 & UC23 & UC24 & UC25
    T --- UC2 & UC4 & UC5 & UC6 & UC9 & UC10 & UC11 & UC12 & UC13 & UC22
    S --- UC2 & UC5 & UC14 & UC15 & UC16 & UC17 & UC13 & UC19 & UC22
    A --- UC2 & UC18 & UC15 & UC13 & UC5

    UC1 -. «include» .-> UC3
    UC2 -. «include» .-> UC3
    UC11 -. «include» .-> UC10
    UC16 -. «include» .-> UCX
    UC22 -. «extend» .-> UC21

    UC2 --- KC
    UC1 --- KC
    UC18 --- KC
    UC3 --- BR

    classDef must fill:#E3F2FD,stroke:#1E88E5,color:#0D47A1
    classDef should fill:#FFFFFF,stroke:#64B5F6,color:#1565C0,stroke-dasharray:4 3
    classDef actor fill:#FFFFFF,stroke:#0D47A1,color:#0D47A1
    class UC1,UC2,UC3,UC4,UC5,UC6,UC7,UC8,UC9,UC10,UC11,UC12,UC13,UC14,UC15,UC16,UC17,UC18,UCX must
    class UC19,UC20,UC21,UC22,UC23,UC24,UC25 should
    class V,E,T,S,A,KC,BR actor
```

## Description textuelle des cas principaux

| Cas | Acteur | Pré-condition | Scénario nominal | Post-condition |
|---|---|---|---|---|
| Se pré-inscrire | Visiteur | Année académique courante ouverte | Remplit le formulaire → compte Keycloak créé (rôle ETUDIANT) → dossier `PENDING` → e-mail de bienvenue | Le visiteur peut se connecter et suivre son dossier |
| S'authentifier | Tous | Compte actif | Redirection Keycloak → login → retour avec jetons → l'application enregistre la session → e-mail « nouvelle connexion » | Session valable 30 jours |
| Valider une inscription | Scolarité | Dossier `PENDING` | Contrôle du dossier → validation → matricule généré → notification à l'étudiant | Dossier `VALIDATED` |
| Saisir les notes | Enseignant | Être l'enseignant de la matière | Choisit l'évaluation → saisit les notes des inscrits → enregistre → publie | Notes visibles, étudiants notifiés |
| Planifier l'emploi du temps | Scolarité | Matières et salles existantes | Crée un créneau → contrôle des conflits → enregistrement | Créneau visible par les étudiants du niveau |
