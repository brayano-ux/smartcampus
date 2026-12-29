# Guide de contribution — équipe SmartCampus (3 développeurs)

## 1. Branches (Git Flow simplifié)

| Branche | Rôle | Règle |
|---|---|---|
| `main` | Production (déployée automatiquement sur Render) | Protégée : merge **uniquement** depuis `develop` via PR |
| `develop` | Intégration | Protégée : PR + 1 revue + CI verte |
| `feature/<sujet>` | Une fonctionnalité | Créée depuis `develop` |
| `fix/<sujet>` | Correction | Créée depuis `develop` (ou `main` si urgence → `hotfix/`) |

```powershell
git switch develop
git pull
git switch -c feature/saisie-notes
```

## 2. Commits (Conventional Commits)

```
feat(grading): saisie groupée des notes
fix(auth): e-mail de connexion envoyé deux fois
docs(uml): mise à jour du diagramme de classes
chore(docker): image keycloak 26.4
```
Types : `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `style`, `perf`.

## 3. Pull Requests

1. Une PR = une fonctionnalité, petite et lisible.
2. Remplir le modèle de PR, lier l'issue (`Closes #12`).
3. **Au moins 1 approbation** d'un autre membre + CI verte avant le merge.
4. Merge en **squash** vers `develop`.

## 4. Base de données

- Ne **jamais** modifier une migration déjà mergée (`V1__schema.sql`, `V2__…`).
- Toute évolution = nouveau fichier `database/migrations/V{n}__description.sql`.
- Avant de créer une migration, vérifier sur `develop` le dernier numéro utilisé pour éviter les doublons entre membres.

## 5. Sécurité : le dépôt est PUBLIC

- Aucun secret dans le code : utiliser `.env` (ignoré par Git) et les variables Render.
- Si un secret est commité par erreur : le **révoquer immédiatement** (Brevo, Neon, Keycloak), puis le retirer de l'historique.
- Activer sur GitHub : *Settings › Code security* → **Secret scanning** et **Push protection**.

## 6. Configuration GitHub à faire une fois (propriétaire du dépôt)

1. *Settings › Collaborators* : inviter les 2 autres membres (rôle **Write**).
2. *Settings › Branches* : règles de protection sur `main` et `develop` (PR obligatoire, 1 approbation, CI `Backend`, `Frontend` requise, pas de push forcé).
3. *Settings › General* : autoriser uniquement le **Squash merge**, supprimer les branches après merge.
4. Créer un *Project* (tableau Kanban) avec les issues issues du fichier `docs/01-fonctionnalites-moscow.md`.

## 7. Répartition suggérée

| Membre | Responsabilité principale |
|---|---|
| Membre 1 | Backend : sécurité Keycloak, utilisateurs, inscriptions, e-mails Brevo |
| Membre 2 | Backend + BD : académique, emploi du temps, notes, absences, migrations |
| Membre 3 | Frontend Angular : design, écrans, intégration API ; build du frontend dans l'image Render |

Chacun relit les PR des autres : c'est la meilleure façon de connaître tout le projet.
