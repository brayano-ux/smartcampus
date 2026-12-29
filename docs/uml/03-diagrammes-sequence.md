# Diagrammes de séquence — SmartCampus

Les trois scénarios les plus critiques du MVP.

## 1. Authentification Keycloak + e-mail de connexion Brevo

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilisateur
    participant F as Frontend Angular (Vercel)
    participant K as Keycloak (Render)
    participant B as API Spring Boot (Render)
    participant DB as PostgreSQL (Neon)
    participant BR as Brevo API

    U->>F: Ouvre SmartCampus
    F->>K: Redirection /auth (Authorization Code + PKCE)
    K-->>U: Page de connexion
    U->>K: E-mail + mot de passe
    K->>K: Vérifie les identifiants, crée la session SSO (30 j)
    K-->>F: Redirection avec code d'autorisation
    F->>K: POST /token (code + code_verifier)
    K-->>F: access_token (15 min) + refresh_token (30 j)
    F->>B: POST /api/auth/login-event (Bearer access_token)
    B->>K: Vérifie la signature du JWT (JWKS, mis en cache)
    B->>DB: Recherche / crée AppUser (keycloak_id = sub)
    B->>DB: INSERT login_event (session_id = sid)
    alt Nouvelle session (sid inconnu)
        B-)BR: POST /v3/smtp/email « Nouvelle connexion » (asynchrone)
        BR-->>B: 201 messageId
        B->>DB: INSERT email_log (SENT)
    else Session déjà enregistrée
        B->>B: Aucun e-mail (déduplication)
    end
    B-->>F: 204 No Content
    F->>B: GET /api/me
    B-->>F: Profil + rôle
    F-->>U: Tableau de bord selon le rôle

    Note over F,K: Toutes les ~15 min, keycloak-js renouvelle l'access_token<br/>avec le refresh_token, sans nouvelle saisie, pendant 30 jours.
```

## 2. Pré-inscription d'un étudiant + e-mail de bienvenue

```mermaid
sequenceDiagram
    autonumber
    actor V as Visiteur
    participant F as Frontend Angular
    participant B as API Spring Boot
    participant K as Keycloak Admin API
    participant DB as PostgreSQL
    participant BR as Brevo API

    V->>F: Remplit le formulaire de pré-inscription
    F->>B: GET /api/public/programs (filières + niveaux)
    B-->>F: Liste
    V->>F: Valide le formulaire
    F->>B: POST /api/public/register
    B->>B: Validation (Bean Validation, mot de passe fort)
    B->>DB: E-mail déjà utilisé ?
    alt E-mail existant
        B-->>F: 409 Conflict
        F-->>V: « Un compte existe déjà avec cet e-mail »
    else Nouveau
        B->>K: POST /token (client_credentials, client backend)
        K-->>B: Jeton de service
        B->>K: POST /admin/realms/smartcampus/users
        K-->>B: 201 Location: .../users/{id}
        B->>K: Assigne le rôle ETUDIANT
        B->>DB: INSERT app_user, student, enrollment (PENDING) [transaction]
        alt Échec en base
            B->>K: DELETE user (compensation)
            B-->>F: 500
        end
        B-)BR: E-mail « Bienvenue, dossier en attente »
        B-->>F: 201 Created
        F-->>V: « Compte créé, vous pouvez vous connecter »
    end
```

## 3. Saisie des notes par un enseignant

```mermaid
sequenceDiagram
    autonumber
    actor T as Enseignant
    participant F as Frontend Angular
    participant B as API Spring Boot
    participant DB as PostgreSQL

    T->>F: Ouvre « Mes matières » → une évaluation
    F->>B: GET /api/evaluations/{id}/grades
    B->>DB: Vérifie que l'enseignant est celui de la matière
    alt Pas l'enseignant de la matière
        B-->>F: 403 Forbidden
    else Autorisé
        B->>DB: Étudiants inscrits (VALIDATED) au niveau + notes existantes
        B-->>F: Grille de saisie
        T->>F: Saisit les notes (0 à 20)
        F->>B: PUT /api/evaluations/{id}/grades [ {studentId, value, comment} ]
        B->>B: Valide chaque note (0 ≤ note ≤ 20, étudiant inscrit)
        B->>DB: UPSERT grade (une seule transaction)
        opt Évaluation publiée
            B->>DB: INSERT notification (GRADE) pour chaque étudiant
        end
        B-->>F: 200 Grille mise à jour
        F-->>T: « Notes enregistrées »
    end
```
