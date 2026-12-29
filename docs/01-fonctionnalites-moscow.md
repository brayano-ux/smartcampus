# SmartCampus — Fonctionnalités et priorisation MoSCoW

> Périmètre : **un seul campus**. Plateforme web de gestion de la vie universitaire.
> Échelle de notation : **/20**. Monnaie : **XAF (FCFA)**.

## 1. Acteurs (rôles Keycloak)

| Rôle | Description |
|---|---|
| `ADMIN` | Administrateur de la plateforme : utilisateurs, paramétrage, supervision |
| `SCOLARITE` | Service de la scolarité : inscriptions, structure académique, emplois du temps, frais, documents |
| `ENSEIGNANT` | Enseignant : évaluations, saisie des notes, appel (absences), annonces de cours |
| `ETUDIANT` | Étudiant : consultation (notes, emploi du temps, absences, frais), demandes, réclamations, vie associative |
| Visiteur | Non connecté : pré-inscription en ligne |
| Brevo / Keycloak | Systèmes externes : envoi d'e-mails, authentification |

## 2. Priorisation MoSCoW

### 🟥 MUST HAVE — indispensable pour la première version (MVP)

| # | Fonctionnalité | Acteurs | Détails |
|---|---|---|---|
| M1 | Authentification Keycloak (SSO, OpenID Connect + PKCE) | Tous | Page de connexion Keycloak, rôles, session de 30 jours via refresh token |
| M2 | Pré-inscription en ligne | Visiteur | Création du compte Keycloak (rôle ETUDIANT) + dossier d'inscription « EN ATTENTE » |
| M3 | E-mails Brevo à l'inscription et à la connexion | Système | E-mail de bienvenue ; e-mail « nouvelle connexion » (date, appareil, IP) |
| M4 | Gestion des utilisateurs | ADMIN | Créer enseignants/agents, activer/désactiver, e-mail de définition du mot de passe |
| M5 | Profil utilisateur | Tous | Consulter / modifier ses informations |
| M6 | Structure académique | ADMIN, SCOLARITE | Départements, filières, niveaux (L1…M2), matières/UE (crédits, coefficient), années académiques |
| M7 | Gestion des inscriptions administratives | SCOLARITE | Valider / rejeter les pré-inscriptions, génération du matricule, réinscription annuelle |
| M8 | Emploi du temps | SCOLARITE (écriture), tous (lecture) | Créneaux CM/TD/TP, salles, **détection des conflits** salle/enseignant |
| M9 | Évaluations et notes | ENSEIGNANT, SCOLARITE | Évaluations pondérées (CC, TP, examen, rattrapage), saisie groupée des notes |
| M10 | Relevé de notes | ETUDIANT, SCOLARITE | Moyennes par matière, moyenne générale pondérée, crédits validés (≥ 10/20) |
| M11 | Gestion des absences | ENSEIGNANT, SCOLARITE, ETUDIANT | Appel par séance, justification par la scolarité, consultation par l'étudiant |
| M12 | Annonces | ADMIN, SCOLARITE, ENSEIGNANT | Annonces ciblées par rôle, épinglage, date d'expiration |
| M13 | Tableau de bord par rôle | Tous | Indicateurs clés selon le rôle |
| M14 | Sécurité et traçabilité | Système | Contrôle d'accès par rôle, journal des connexions, journal des e-mails |

### 🟧 SHOULD HAVE — important, prévu juste après le MVP

| # | Fonctionnalité | Acteurs | Détails |
|---|---|---|---|
| S1 | Frais de scolarité et paiements | SCOLARITE, ETUDIANT | Montant par niveau, enregistrement des paiements (espèces, Mobile Money, virement), solde |
| S2 | Réclamations sur les notes | ETUDIANT, ENSEIGNANT, SCOLARITE | Dépôt, traitement, réponse |
| S3 | Demandes de documents | ETUDIANT, SCOLARITE | Attestation d'inscription, relevé de notes, certificat de scolarité |
| S4 | Notifications dans l'application | Tous | Nouvelle note, inscription validée, réponse à une réclamation… |
| S5 | Événements du campus | ADMIN, SCOLARITE, ETUDIANT | Création, inscription aux événements avec capacité |
| S6 | Clubs et associations | ETUDIANT, ADMIN | Liste des clubs, adhésion |
| S7 | Bibliothèque | SCOLARITE, ETUDIANT, ENSEIGNANT | Catalogue, emprunts, retours, retards |

### 🟨 COULD HAVE — souhaitable si le temps le permet

| # | Fonctionnalité |
|---|---|
| C1 | Logement universitaire (cité U) : résidences, chambres, demandes |
| C2 | Restauration : menus du restaurant universitaire |
| C3 | Messagerie interne étudiants / enseignants |
| C4 | Offres de stage et suivi |
| C5 | Export PDF (relevé, attestations) avec QR code de vérification |
| C6 | Statistiques avancées (taux de réussite, assiduité) et graphiques |
| C7 | Notifications par e-mail Brevo (nouvelle note, rappel de paiement) |

### ⬜ WON'T HAVE (pour cette version)

| # | Fonctionnalité | Raison |
|---|---|---|
| W1 | Paiement en ligne intégré (Mobile Money / carte) | Contrats et conformité avec les opérateurs de paiement |
| W2 | Application mobile native | L'application web responsive suffit pour la V1 |
| W3 | Multi-campus | Périmètre : un seul campus |
| W4 | Cours en ligne / visioconférence (LMS) | Hors périmètre ; outils existants (Moodle, Meet) |

## 3. Règles métier principales

1. Un étudiant a **une seule inscription par année académique** (un niveau).
2. Le matricule est généré à la validation de la **première** inscription : `SC{année}{numéro sur 4 chiffres}` (ex. `SC20260042`).
3. Moyenne d'une matière = Σ(note × poids) / Σ(poids) des évaluations ; une note de rattrapage remplace la note d'examen si elle est supérieure.
4. Moyenne générale = Σ(moyenne matière × coefficient) / Σ(coefficients). Une matière est validée si sa moyenne est ≥ 10 : ses crédits sont alors acquis.
5. Deux créneaux ne peuvent pas utiliser la même salle, ni le même enseignant, au même moment (contrôle à la création → HTTP 409).
6. Seul l'enseignant de la matière (ou la scolarité) peut saisir les notes de ses évaluations.
7. L'e-mail « nouvelle connexion » est envoyé **une seule fois par session Keycloak** (claim `sid`).
8. Session : jeton d'accès de **15 min**, renouvelé automatiquement par un refresh token valable **30 jours**.
