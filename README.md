# 🎓 SmartCampus

Plateforme web de **gestion de la vie universitaire** pour un campus : inscriptions, emplois du temps, notes et relevés, absences, annonces, frais de scolarité, réclamations, demandes de documents, événements, clubs et bibliothèque.

| Couche | Technologie | Hébergement |
|---|---|---|
| Frontend | Angular 21 · Font Awesome · thème bleu clair / blanc | **Vercel** |
| Backend | Spring Boot 3 · Java 21 · Maven · Flyway | **Render** (Docker) |
| Authentification | **Keycloak 26** (OpenID Connect + PKCE) | **Render** (Docker) |
| Base de données | PostgreSQL 17 | **Neon** |
| E-mails | **Brevo** (API transactionnelle + SMTP pour Keycloak) | — |
| Tests d'API | **Postman** (dossier `postman/`) | — |

## Architecture

```mermaid
flowchart LR
    U([Navigateur]) -->|HTTPS| V[Angular<br/>Vercel]
    V -->|OIDC + PKCE| K[Keycloak<br/>Render]
    V -->|REST + JWT| A[API Spring Boot<br/>Render]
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

### 2. Render (Keycloak + API)
1. *New › Blueprint* → choisir ce dépôt : `render.yaml` crée `smartcampus-auth` et `smartcampus-api`.
2. Renseigner les variables demandées (voir les commentaires dans `render.yaml`).
3. Recopier la valeur générée de `KC_BACKEND_CLIENT_SECRET` (service auth) dans `KEYCLOAK_BACKEND_CLIENT_SECRET` (service API).
4. Le schéma est créé automatiquement par Flyway au premier démarrage de l'API.
5. Créer le premier administrateur dans la console Keycloak (*Users › Add user*), lui donner le rôle `ADMIN` et un mot de passe.

### 3. Vercel (frontend)
1. *Add New › Project* → ce dépôt, **Root Directory** : `frontend`.
2. Variables : `API_URL` (`https://smartcampus-api.onrender.com/api`), `KEYCLOAK_URL` (`https://smartcampus-auth.onrender.com`), `KEYCLOAK_REALM` (`smartcampus`), `KEYCLOAK_CLIENT_ID` (`smartcampus-frontend`).
3. Reporter l'URL Vercel finale dans `FRONTEND_URL` et `CORS_ALLOWED_ORIGINS` sur Render.

### 4. Brevo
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

- Le dépôt est **public** : aucun secret n'y figure (`.env` ignoré ; secrets dans Render et Vercel).
- Authentification déléguée à Keycloak : aucun mot de passe dans la base de l'application.
- Protection contre le brute force (5 essais), politique de mot de passe forte, PKCE, rotation des refresh tokens.
- Contrôle d'accès par rôle côté API (`@PreAuthorize`) **et** côté interface (guards Angular).
- Journal des connexions, avec un e-mail d'alerte à chaque nouvelle session.
