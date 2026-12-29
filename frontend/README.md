# SmartCampus — Frontend (Angular 21)

Application web de gestion de la vie universitaire (un seul campus) : inscriptions, emploi du temps,
notes, absences, annonces, frais, réclamations, documents, événements, clubs et bibliothèque.

| Élément | Choix |
|---|---|
| Framework | Angular 21 (composants standalone, signals, `@if/@for`, zoneless, routes chargées à la demande) |
| Authentification | Keycloak 26 — `keycloak-angular` 21 + `keycloak-js` 26 (Authorization Code + PKCE S256, `check-sso`) |
| Icônes | Font Awesome 7 via `@fortawesome/angular-fontawesome` 4 (solid + regular) |
| Styles | SCSS, design system maison (variables CSS) — bleu clair `#4FA9E8` et blanc |
| Tests | Vitest + jsdom (`ng test`) |
| Hébergement | Render, servi par Spring Boot dans le même service que l'API (`Dockerfile` racine, `API_URL=/api`) · Docker/nginx en local |

## Démarrage en local

Prérequis : Node.js 22, npm 10, Docker Desktop.

```bash
# 1. À la racine du dépôt : base de données, Keycloak et API
docker compose up -d postgres keycloak backend

# 2. Frontend en mode développement (rechargement à chaud)
cd frontend
npm install
npm start            # http://localhost:4200
```

| Service | URL |
|---|---|
| Frontend | http://localhost:4200 |
| API | http://localhost:8080/api (Swagger : `/swagger-ui.html`) |
| Keycloak | http://localhost:8180 (realm `smartcampus`, client public `smartcampus-frontend`) |

> Pour tout lancer en conteneurs (frontend nginx compris) : `docker compose up -d --build` à la racine.
> Le port 4200 est alors servi par le conteneur : arrêtez `npm start` avant.

### Commandes utiles

| Commande | Rôle |
|---|---|
| `npm start` | serveur de développement (`environment.ts`) |
| `npm run build` | build de production (`environment.prod.ts`) dans `dist/smartcampus-web/browser` |
| `npm run build:vercel` | génère `environment.prod.ts` à partir des variables d'environnement puis build de production |
| `npm test` | tests unitaires (Vitest, mode watch) · `npm run test:ci` : une seule exécution |

## Variables d'environnement (Vercel / Docker)

`scripts/set-env.mjs` réécrit `src/environments/environment.prod.ts` au moment du build.

| Variable | Exemple (production) | Défaut |
|---|---|---|
| `API_URL` | `https://smartcampus-api.onrender.com/api` | `http://localhost:8080/api` |
| `KEYCLOAK_URL` | `https://smartcampus-auth.onrender.com` | `http://localhost:8180` |
| `KEYCLOAK_REALM` | `smartcampus` | `smartcampus` |
| `KEYCLOAK_CLIENT_ID` | `smartcampus-frontend` | `smartcampus-frontend` |

### Déploiement Vercel (alternative, non utilisée par défaut)

> Par défaut, le frontend est déployé avec l'API dans le service Render `smartcampus` (voir le README racine).

1. *Import Project* → dépôt GitHub → **Root Directory : `frontend`**.
2. `vercel.json` fournit déjà : `npm ci`, `npm run build:vercel`, sortie `dist/smartcampus-web/browser`,
   réécriture SPA vers `index.html`, en-têtes de sécurité et cache long des fichiers à empreinte.
3. Renseigner les 4 variables ci-dessus dans *Settings → Environment Variables*.
4. Côté Keycloak : ajouter l'URL Vercel dans *Valid redirect URIs* (`https://<app>.vercel.app/*`),
   *Web origins* et *Valid post logout redirect URIs* du client `smartcampus-frontend`
   (variable `FRONTEND_URL` du realm). Côté API : ajouter l'URL à `CORS_ALLOWED_ORIGINS`.

### Image Docker

```bash
docker build -t smartcampus-web \
  --build-arg API_URL=http://localhost:8080/api \
  --build-arg KEYCLOAK_URL=http://localhost:8180 .
docker run -p 4200:80 smartcampus-web
```

Build multi-étapes `node:22-alpine` → `nginx:alpine` (`nginx.conf` : repli SPA, gzip, cache, en-têtes de sécurité).

## Authentification

- Au chargement, `keycloak-js` fait un `check-sso` silencieux (`public/silent-check-sso.html`) : les pages publiques
  restent accessibles sans redirection.
- **Se connecter** → page de connexion Keycloak (PKCE S256). Le jeton d'accès (15 min) est renouvelé
  automatiquement grâce au refresh token (session de **30 jours**) : avant chaque appel API (intercepteur) et à
  l'expiration (`onTokenExpired`).
- Après connexion : `POST /api/auth/login-event` **une seule fois par session Keycloak** (claim `sid` mémorisé en
  `sessionStorage`) — déclenche l'e-mail Brevo « nouvelle connexion » — puis `GET /api/me`.
- Le jeton n'est envoyé **qu'à l'API SmartCampus** (`environment.apiUrl`), jamais aux endpoints `/api/public/**`
  ni à des domaines tiers.
- Les menus et routes sont filtrés selon les rôles du realm : `ADMIN`, `SCOLARITE`, `ENSEIGNANT`, `ETUDIANT`.

## Structure du code

```
src/
├── environments/              environment.ts (dev) · environment.prod.ts (généré au build)
├── styles.scss                design system global (boutons, formulaires, tableaux, badges…)
├── styles/_tokens.scss        couleurs, typographie, ombres, points de rupture
└── app/
    ├── app.config.ts          providers : Keycloak, routeur, HttpClient + intercepteurs, icônes, locale fr
    ├── app.routes.ts          routes publiques + espace /app (lazy loading, gardes de rôle)
    ├── core/
    │   ├── auth/              AuthService (signals), provider Keycloak, authGuard / roleGuard
    │   ├── interceptors/      auth (Bearer + refresh) · error (ProblemDetail → toast)
    │   ├── http/              helpers API (URL, HttpParams, messages d'erreur, requêtes « silencieuses »)
    │   ├── models/            interfaces TypeScript de tous les DTO du contrat d'API
    │   ├── services/          services transverses (structure académique, notifications, toasts)
    │   └── icons.ts           registre Font Awesome
    ├── shared/                composants UI (page-header, stat-card, modal, confirm, pagination, badges,
    │                          grille hebdomadaire, états vide/chargement), pipes FR, validateurs
    ├── layout/                shell : barre latérale par rôle, barre supérieure (cloche, menu utilisateur)
    └── features/              un dossier par fonctionnalité (service + pages)
        ├── public/            accueil, pré-inscription
        ├── dashboard/  profile/  schedule/  grades/  absences/  enrollments/  students/
        ├── finance/  claims/  documents/  announcements/  notifications/
        ├── events/  clubs/  library/  structure/  users/  errors/
```

## Écrans

| Route | Rôles | Écran |
|---|---|---|
| `/` | public | Accueil |
| `/inscription` | public | Pré-inscription (filière → niveau, validation du mot de passe, e-mail déjà utilisé) |
| `/app` | tous | Tableau de bord selon le rôle |
| `/app/profil` | tous | Profil |
| `/app/emploi-du-temps` | tous | Grille hebdomadaire (édition et conflits pour SCOLARITE/ADMIN) |
| `/app/annonces` · `/app/notifications` | tous | Annonces · notifications |
| `/app/evenements` · `/app/clubs` · `/app/bibliotheque` | tous | Vie du campus |
| `/app/mes-notes` · `/app/mes-absences` · `/app/ma-situation-financiere` · `/app/mes-inscriptions` · `/app/mes-reclamations` · `/app/mes-documents` | ETUDIANT | Espace étudiant |
| `/app/matieres` → `/:courseId` → `/evaluations/:evaluationId` | ENSEIGNANT, SCOLARITE, ADMIN | Matières → évaluations → saisie des notes |
| `/app/appel` | ENSEIGNANT, SCOLARITE | Appel |
| `/app/reclamations` | ENSEIGNANT, SCOLARITE, ADMIN | Traitement des réclamations |
| `/app/inscriptions` · `/app/absences` · `/app/paiements` · `/app/demandes-documents` · `/app/structure` | SCOLARITE, ADMIN | Scolarité |
| `/app/etudiants` · `/app/etudiants/:id` | SCOLARITE, ADMIN, ENSEIGNANT | Annuaire et fiche étudiant |
| `/app/utilisateurs` | ADMIN | Comptes |
| `/app/acces-refuse` · `**` | — | 403 · 404 |

## Conventions de l'équipe

- Code en anglais, interface en français ; composants standalone `OnPush` + signals.
- Un service par fonctionnalité (`features/<nom>/<nom>.service.ts`) ; modèles uniquement dans `core/models`.
- Les erreurs HTTP sont affichées automatiquement (toast). Pour gérer une erreur dans le composant
  (ex. 409), passer `silent()` en option de la requête.
- Avant une Pull Request : `npm run build` et `npm run test:ci` doivent passer.
