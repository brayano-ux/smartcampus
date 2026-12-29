# 🎓 SmartCampus

Plateforme web de **gestion de la vie universitaire** pour un campus : inscriptions, emplois du temps, notes et relevés, absences, annonces, frais de scolarité, réclamations, demandes de documents, événements, clubs et bibliothèque.

| Couche | Technologie | Hébergement |
|---|---|---|
| Frontend | Angular 21 · Font Awesome · thème bleu clair / blanc | **Render** — même service que l'API |
| Backend | Spring Boot 3 · Java 21 · Maven · Flyway | **Render** (Docker, image unique avec le frontend) |
| Authentification | **Keycloak 26** (OpenID Connect + PKCE) | **Render** (Docker) |
| Base de données | PostgreSQL 17 | **Neon** |
| E-mails | **Brevo** (API transactionnelle + SMTP pour Keycloak) | — |
| Tests d'API | **Postman** (dossier `postman/`) | — |

## Architecture

```mermaid
flowchart LR
    U([Navigateur]) -->|HTTPS /| A[Service smartcampus<br/>Angular + API Spring Boot<br/>Render]
    U -->|OIDC + PKCE| K[Keycloak<br/>Render]
    U -->|REST /api + JWT| A
    A -->|JWKS| K
    A -->|Admin API| K
    A -->|JDBC| N[(Neon<br/>base smartcampus)]
    K -->|JDBC| NK[(Neon<br/>base keycloak)]
    A -->|API v3| B[Brevo]
    K -->|SMTP| B
```

**Sessions** : jeton d'accès de 15 min, renouvelé automatiquement par un refresh token valable **30 jours**. L'utilisateur reste connecté un mois sans qu'un jeton volé reste utilisable longtemps.

## Structure du dépôt

```
smartcampus/
├── backend/                 API Spring Boot (Maven)
├── frontend/                Application Angular
├── database/
│   ├── migrations/          Scripts SQL Flyway (V1 schéma, V2 données de référence)
│   ├── seed-dev/            Données de démonstration (profil dev uniquement)
│   └── docker/              Initialisation Postgres local
├── keycloak/
│   ├── realm/               Configuration du realm (rôles, clients, durée des sessions, SMTP Brevo)
│   ├── dev/                 Comptes de démonstration (local uniquement)
│   └── Dockerfile           Image Keycloak de production
├── docs/
│   ├── 01-fonctionnalites-moscow.md
│   ├── 02-contrat-api.md
│   └── uml/                 Cas d'utilisation, classes, séquences
├── postman/                 Collection + environnements
├── docker-compose.yml       Environnement local complet
├── render.yaml              Déploiement Render (Blueprint)
└── .github/                 CI, modèles d'issues et de PR
```

## Démarrage rapide (local)

Prérequis : Docker Desktop, Git. Pour développer sans Docker : Java 21, Node 22.

```powershell
git clone https://github.com/<organisation>/smartcampus.git
```
```powershell
cd smartcampus; Copy-Item .env.example .env
```
```powershell
docker compose up -d --build
```

| Service | URL |
|---|---|
| Application | http://localhost:4200 |
| API + Swagger | http://localhost:8080/swagger-ui.html |
| Keycloak (console : `admin` / `admin`) | http://localhost:8180 |

### Comptes de démonstration (local uniquement)

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | admin@smartcampus.local | Admin@2026 |
| Scolarité | scolarite@smartcampus.local | Scolarite@2026 |
| Enseignant | enseignant@smartcampus.local | Enseignant@2026 |
| Étudiant | etudiant@smartcampus.local | Etudiant@2026 |

> Ces comptes ne sont **jamais** importés en production (`keycloak/dev/` n'est pas copié dans l'image).

### Développement sans conteneur pour l'API ou le frontend

```powershell
docker compose up -d postgres keycloak
```
```powershell
cd backend; ./mvnw spring-boot:run "-Dspring-boot.run.profiles=dev"
```
```powershell
cd frontend; npm install; npm start
```

## Déploiement

### 1. Neon (base de données)
1. Créer un projet Neon, puis **deux bases** : `smartcampus` et `keycloak`.
2. Récupérer l'hôte, l'utilisateur et le mot de passe. URL JDBC : `jdbc:postgresql://<hôte>.neon.tech/<base>?sslmode=require` (utiliser l'hôte **sans** `-pooler` pour Flyway et Keycloak).

### 2. Render (Keycloak + application)
Le frontend et l'API sont dans **un seul service** : le `Dockerfile` racine construit Angular, l'embarque dans le jar
Spring Boot, et Spring Boot sert l'application sur `/` et l'API sur `/api` (même origine, donc pas de CORS à gérer).

1. *New › Blueprint* → choisir ce dépôt : `render.yaml` crée `smartcampus-auth` (Keycloak) et `smartcampus` (application + API).
2. Renseigner les variables demandées (voir les commentaires dans `render.yaml`) :
   - service `smartcampus` : `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` (Neon, base `smartcampus`),
     `KEYCLOAK_SERVER_URL` = `https://smartcampus-auth.onrender.com` (aussi utilisée au build du frontend),
     `KEYCLOAK_ISSUER_URI` = `https://smartcampus-auth.onrender.com/realms/smartcampus`,
     `FRONTEND_URL` et `CORS_ALLOWED_ORIGINS` = l'URL du service, ex. `https://smartcampus.onrender.com` ;
   - service `smartcampus-auth` : `FRONTEND_URL` = cette même URL (redirections de connexion autorisées).
3. Recopier la valeur générée de `KC_BACKEND_CLIENT_SECRET` (service auth) dans `KEYCLOAK_BACKEND_CLIENT_SECRET` (service `smartcampus`).
4. Le schéma est créé automatiquement par Flyway au premier démarrage.
5. Créer le premier administrateur dans la console Keycloak (*Users › Add user*), lui donner le rôle `ADMIN` et un mot de passe.

> Si l'URL de Keycloak change, redéployer le service `smartcampus` : elle est intégrée au build du frontend.

### 3. Brevo
1. Valider un expéditeur (*Senders, Domains & Dedicated IPs*). Idéalement, authentifier le domaine (SPF/DKIM).
2. Créer une **clé API v3** → `BREVO_API_KEY` (API).
3. Récupérer les identifiants **SMTP** → `BREVO_SMTP_LOGIN` / `BREVO_SMTP_PASSWORD` (Keycloak, pour « mot de passe oublié »).

## Tests de l'API avec Postman

1. Importer les fichiers du dossier `postman/` (collection + 2 environnements).
2. Choisir l'environnement **SmartCampus - Local**.
3. Collection › *Authorization* › **Get New Access Token** → connexion Keycloak dans le navigateur → *Use Token*.
4. Lancer les requêtes ou toute la collection (*Run collection*). Changer de compte pour tester chaque rôle.

## Documentation

- [Fonctionnalités et priorisation MoSCoW](docs/01-fonctionnalites-moscow.md)
- [Contrat d'API](docs/02-contrat-api.md)
- [Diagramme de cas d'utilisation](docs/uml/01-diagramme-cas-utilisation.md)
- [Diagramme de classes](docs/uml/02-diagramme-classes.md)
- [Diagrammes de séquence](docs/uml/03-diagrammes-sequence.md)
- [Guide de contribution (équipe)](CONTRIBUTING.md)

## Sécurité

- Le dépôt est **public** : aucun secret n'y figure (`.env` ignoré ; secrets dans Render).
- Authentification déléguée à Keycloak : aucun mot de passe dans la base de l'application.
- Protection contre le brute force (5 essais), politique de mot de passe forte, PKCE, rotation des refresh tokens.
- Contrôle d'accès par rôle côté API (`@PreAuthorize`) **et** côté interface (guards Angular).
- Journal des connexions, avec un e-mail d'alerte à chaque nouvelle session.
