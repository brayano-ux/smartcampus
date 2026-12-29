# SmartCampus — API (Spring Boot)

API REST de gestion de la vie universitaire (un seul campus) : Java 21, Spring Boot 3.5, PostgreSQL (Flyway),
Keycloak (resource server OAuth2 / JWT), e-mails transactionnels Brevo.

- Contrat d'API : [`../docs/02-contrat-api.md`](../docs/02-contrat-api.md)
- Règles métier : [`../docs/01-fonctionnalites-moscow.md`](../docs/01-fonctionnalites-moscow.md) §3
- Swagger UI : http://localhost:8080/swagger-ui.html — OpenAPI : http://localhost:8080/v3/api-docs

## Lancer en local

Prérequis : JDK 21, Docker (pour PostgreSQL + Keycloak). Maven est fourni par le wrapper (`./mvnw`).

```bash
# 1. Depuis la racine du dépôt : base de données + Keycloak (realm et utilisateurs de démo importés)
docker compose up -d postgres keycloak

# 2. Lancer l'API avec le profil dev (migrations + données de démonstration)
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev        # Windows : mvnw.cmd ...
```

Le profil `dev` applique `database/migrations` **et** `database/seed-dev` (comptes de démo
`admin@`, `scolarite@`, `enseignant@`, `etudiant@smartcampus.local`). Le profil `prod` n'applique que les migrations.

Pour tout lancer dans Docker (API comprise) : `docker compose up -d --build` à la racine.

### Tests

```bash
./mvnw verify
```

- tests unitaires : calcul des moyennes / crédits, conflits d'emploi du temps, matricules, journal des connexions ;
- test de tranche `@WebMvcTest` (401 / 403 / 200 / 400) ;
- test d'intégration `SmartCampusApplicationIT` : PostgreSQL **embarqué** (zonky, pas besoin de Docker),
  contexte complet en profil `dev` → vérifie Flyway V1 + V2 + R__demo_data et la validation Hibernate de toutes les entités.

### Tester avec Postman

Client Keycloak `smartcampus-postman` (Authorization Code + PKCE, callback `https://oauth.pstmn.io/v1/callback`),
URL d'autorisation `http://localhost:8180/realms/smartcampus/protocol/openid-connect/auth`,
URL de jeton `.../protocol/openid-connect/token`. Utiliser ensuite le jeton en `Bearer`.

## Variables d'environnement

| Variable | Défaut (local) | Rôle |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` | `dev` (données de démo) ou `prod` |
| `PORT` | `8080` | port HTTP (fourni par Render) |
| `DB_URL` | `jdbc:postgresql://localhost:5432/smartcampus` | JDBC PostgreSQL (Neon : `...?sslmode=require`) |
| `DB_USERNAME` / `DB_PASSWORD` | `smartcampus` / `smartcampus` | identifiants base |
| `DB_POOL_SIZE` | `10` (`5` en prod) | taille du pool Hikari |
| `KEYCLOAK_SERVER_URL` | `http://localhost:8180` | URL Keycloak (Admin API) |
| `KEYCLOAK_REALM` | `smartcampus` | realm |
| `KEYCLOAK_ISSUER_URI` | `${server}/realms/${realm}` | émetteur attendu (claim `iss`) |
| `KEYCLOAK_JWK_SET_URI` | `${issuer}/protocol/openid-connect/certs` | clés publiques (peut différer de l'émetteur en Docker) |
| `KEYCLOAK_BACKEND_CLIENT_ID` | `smartcampus-backend` | compte de service de l'API |
| `KEYCLOAK_BACKEND_CLIENT_SECRET` | `dev-backend-secret-change-me` | secret du compte de service |
| `KEYCLOAK_FRONTEND_CLIENT_ID` | `smartcampus-frontend` | client utilisé dans les e-mails d'action |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | origines autorisées, séparées par des virgules |
| `FRONTEND_URL` | `http://localhost:4200` | liens des e-mails, redirection après mot de passe |
| `BREVO_API_KEY` | *(vide)* | clé API Brevo ; vide ⇒ e-mails journalisés `SKIPPED` |
| `BREVO_SENDER_EMAIL` / `BREVO_SENDER_NAME` | `no-reply@smartcampus.local` / `SmartCampus` | expéditeur |
| `APP_TIMEZONE` | `Africa/Douala` | fuseau affiché dans les e-mails |
| `SWAGGER_ENABLED` | `true` | (prod) exposer Swagger UI |

## Structure des paquets (par fonctionnalité)

```
com.smartcampus
├── config        propriétés (@ConfigurationProperties), async, OpenAPI, Web MVC, clients HTTP
├── security      SecurityConfig (JWT Keycloak, CORS), conversion des rôles, CurrentUserService, Roles
├── common        PageResponse, exceptions + GlobalExceptionHandler (RFC 7807), utilitaires
├── auth          pré-inscription, /api/public, login-event, client Admin API Keycloak
├── user          utilisateurs (ADMIN), /api/me
├── academic      department, program, level, academicyear, course, room
├── student, teacher, enrollment (matricules)
├── schedule      emploi du temps + détection des conflits
├── grading       évaluations, notes, relevé (TranscriptCalculator)
├── absence, announcement, notification
├── finance       frais et paiements
├── claim, document
├── campuslife    club, event
├── library       livres et emprunts
├── email         Brevo (asynchrone, après commit) + journal email_log
└── dashboard     tableau de bord par rôle
```

Chaque fonctionnalité contient : entité JPA, repository, service transactionnel, contrôleur REST,
DTO `record` (requêtes validées par Bean Validation, réponses avec mapper statique `from(...)`).

## Sécurité

- API sans état ; jetons Keycloak vérifiés (signature via JWKS + émetteur).
- `realm_access.roles` → `ROLE_ADMIN`, `ROLE_SCOLARITE`, `ROLE_ENSEIGNANT`, `ROLE_ETUDIANT` ; contrôle par `@PreAuthorize`.
- Un utilisateur Keycloak inconnu en base est créé automatiquement au premier appel ; un compte désactivé reçoit 403.
- Règles d'appartenance : seul l'enseignant d'une matière (ou la scolarité) gère ses évaluations, notes et absences.
