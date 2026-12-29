# SmartCampus — Contrat d'API REST

- Base : `http://localhost:8080/api` (local) · `https://smartcampus.onrender.com/api` (prod, même service que le frontend)
- Format : JSON, dates ISO-8601 (`2026-10-01`, `2026-10-01T08:00:00Z`), heures `HH:mm`.
- Authentification : `Authorization: Bearer <access_token Keycloak>` sauf `/api/public/**` et `/actuator/health`.
- Documentation interactive : `/swagger-ui.html` (OpenAPI : `/v3/api-docs`).
- Rôles : `ADMIN`, `SCOLARITE`, `ENSEIGNANT`, `ETUDIANT` (realm roles Keycloak → `ROLE_xxx` côté Spring).

## Conventions

**Pagination** (`?page=0&size=20&sort=lastName,asc`) — réponse :
```json
{ "content": [ ... ], "page": 0, "size": 20, "totalElements": 135, "totalPages": 7 }
```

**Erreurs** — RFC 7807 `application/problem+json` :
```json
{ "type": "about:blank", "title": "Conflit d'emploi du temps", "status": 409,
  "detail": "La salle AMPHI-A est déjà occupée le lundi de 08:00 à 10:00",
  "instance": "/api/schedule", "errors": { "email": "doit être une adresse e-mail valide" } }
```
Codes : 400 validation · 401 non authentifié · 403 rôle insuffisant · 404 introuvable · 409 conflit/doublon.

Légende des accès : 🌐 public · 🔑 tout utilisateur connecté · rôles cités sinon.

---

## 1. Public & authentification

| Méthode | URL | Accès | Corps / Réponse |
|---|---|---|---|
| GET | `/api/public/programs` | 🌐 | `[ {id, code, name, degreeType, departmentName, levels:[{id, code, name}]} ]` |
| POST | `/api/public/register` | 🌐 | `RegisterRequest` → 201 `{userId, email}` |
| POST | `/api/auth/login-event` | 🔑 | vide → 204 (enregistre la session `sid`, e-mail Brevo si nouvelle) |
| GET | `/api/me` | 🔑 | `MeResponse` |
| PUT | `/api/me` | 🔑 | `{firstName, lastName, phone}` → `MeResponse` |
| GET | `/api/me/dashboard` | 🔑 | `DashboardResponse` |

```jsonc
// RegisterRequest
{ "firstName": "Eric", "lastName": "Mbarga", "email": "eric@mail.com",
  "password": "Motdepasse@2026",            // ≥ 8 car., 1 majuscule, 1 chiffre, 1 spécial
  "phone": "+237699000000", "birthDate": "2005-03-14", "birthPlace": "Yaoundé",
  "gender": "M", "address": "Ngoa-Ekellé", "levelId": 1 }

// MeResponse
{ "id": 4, "keycloakId": "uuid", "email": "...", "firstName": "...", "lastName": "...",
  "phone": "...", "role": "ETUDIANT", "active": true,
  "studentId": 1, "matricule": "SC20260001", "teacherId": null }

// DashboardResponse : "cards" dépend du rôle
{ "role": "ETUDIANT",
  "cards": [ { "key": "average", "label": "Moyenne générale", "value": "13.05", "icon": "chart-line" },
             { "key": "absences", "label": "Absences", "value": "2", "icon": "user-clock" } ],
  "nextSlots": [ ScheduleSlotResponse ], "latestAnnouncements": [ AnnouncementResponse ] }
```

## 2. Utilisateurs (ADMIN)

| Méthode | URL | Accès | Détails |
|---|---|---|---|
| GET | `/api/users?role=&search=&page=&size=` | ADMIN | Page de `UserResponse` |
| GET | `/api/users/{id}` | ADMIN | `UserResponse` |
| POST | `/api/users` | ADMIN | `CreateUserRequest` → 201 ; compte Keycloak + e-mail « définir le mot de passe » |
| PUT | `/api/users/{id}` | ADMIN | `{firstName, lastName, phone}` |
| PATCH | `/api/users/{id}/status` | ADMIN | `{active: false}` → désactive aussi dans Keycloak |

```jsonc
// CreateUserRequest (role ≠ ETUDIANT ; champs teacher* requis si ENSEIGNANT)
{ "firstName": "Emma", "lastName": "Ngono", "email": "...", "phone": "...", "role": "ENSEIGNANT",
  "staffNumber": "ENS-0002", "grade": "Assistant", "specialty": "Réseaux", "departmentId": 1 }
// UserResponse = MeResponse + "createdAt"
```

## 3. Structure académique

Lecture : 🔑 · Écriture (POST/PUT/DELETE) : ADMIN, SCOLARITE.

| Ressource | URL | Filtres | Champs |
|---|---|---|---|
| Départements | `/api/departments` | — | `id, code, name, description, headTeacherId, headTeacherName` |
| Filières | `/api/programs` | `departmentId` | `id, code, name, degreeType, durationYears, departmentId, departmentName` |
| Niveaux | `/api/levels` | `programId` | `id, code, name, yearOrder, programId, programName` |
| Années | `/api/academic-years` | — | `id, label, startDate, endDate, current` ; `PATCH /{id}/current` |
| Matières | `/api/courses` | `levelId, teacherId, semester` | `id, code, title, credits, coefficient, hours, semester, levelId, levelName, teacherId, teacherName` |
| Salles | `/api/rooms` | — | `id, code, name, building, capacity, type` |

`GET /api/academic-years/current` → année courante. `GET /api/me/courses` (ENSEIGNANT) → ses matières.

## 4. Étudiants, enseignants, inscriptions

| Méthode | URL | Accès |
|---|---|---|
| GET | `/api/students?levelId=&search=&page=` | ADMIN, SCOLARITE, ENSEIGNANT |
| GET | `/api/students/{id}` | ADMIN, SCOLARITE, ENSEIGNANT |
| PUT | `/api/students/{id}` | ADMIN, SCOLARITE |
| GET | `/api/teachers?departmentId=` | 🔑 |
| GET | `/api/enrollments?status=&academicYearId=&levelId=&page=` | ADMIN, SCOLARITE |
| POST | `/api/enrollments` `{studentId, levelId, academicYearId}` | SCOLARITE, ADMIN (réinscription) |
| PATCH | `/api/enrollments/{id}/validate` | SCOLARITE, ADMIN → génère le matricule si absent |
| PATCH | `/api/enrollments/{id}/reject` `{reason}` | SCOLARITE, ADMIN |
| GET | `/api/me/enrollments` | ETUDIANT |

```jsonc
// StudentResponse
{ "id": 1, "userId": 4, "matricule": "SC20260001", "firstName": "...", "lastName": "...", "email": "...",
  "phone": "...", "birthDate": "...", "birthPlace": "...", "gender": "M", "address": "...",
  "guardianName": null, "guardianPhone": null, "currentLevel": "L1 - Licence Génie Logiciel" }
// EnrollmentResponse
{ "id": 1, "studentId": 1, "studentName": "Eric Mbarga", "matricule": "SC20260001",
  "academicYearId": 2, "academicYearLabel": "2026-2027", "levelId": 1, "levelName": "Licence 1",
  "programName": "Licence Génie Logiciel", "status": "PENDING", "rejectionReason": null,
  "enrolledAt": "...", "validatedAt": null }
```

## 5. Emploi du temps

| Méthode | URL | Accès |
|---|---|---|
| GET | `/api/schedule?levelId=&teacherId=&roomId=&academicYearId=` | 🔑 |
| GET | `/api/me/schedule` | ETUDIANT (son niveau), ENSEIGNANT (ses cours) |
| POST | `/api/schedule` | ADMIN, SCOLARITE → 409 si conflit salle ou enseignant |
| PUT / DELETE | `/api/schedule/{id}` | ADMIN, SCOLARITE |

```jsonc
// ScheduleSlotRequest
{ "courseId": 1, "roomId": 1, "dayOfWeek": 1, "startTime": "08:00", "endTime": "10:00", "sessionType": "CM" }
// ScheduleSlotResponse (academicYearId = année courante si absent)
{ "id": 1, "courseId": 1, "courseCode": "GL101", "courseTitle": "...", "roomId": 1, "roomCode": "AMPHI-A",
  "teacherName": "Emma Ngono", "levelName": "Licence 1", "dayOfWeek": 1,
  "startTime": "08:00", "endTime": "10:00", "sessionType": "CM" }
```

## 6. Évaluations et notes

| Méthode | URL | Accès |
|---|---|---|
| GET | `/api/courses/{courseId}/evaluations` | ENSEIGNANT (sa matière), SCOLARITE, ADMIN |
| POST | `/api/evaluations` | ENSEIGNANT (sa matière), SCOLARITE |
| PUT / DELETE | `/api/evaluations/{id}` | idem |
| PATCH | `/api/evaluations/{id}/publish` | idem → notifie les étudiants |
| GET | `/api/evaluations/{id}/grades` | idem → grille (tous les inscrits VALIDATED du niveau) |
| PUT | `/api/evaluations/{id}/grades` | idem, corps `[ {studentId, value, comment} ]` |
| GET | `/api/me/transcript?academicYearId=` | ETUDIANT (évaluations publiées seulement) |
| GET | `/api/students/{id}/transcript?academicYearId=` | ADMIN, SCOLARITE |

```jsonc
// EvaluationRequest
{ "courseId": 1, "title": "Contrôle continu 1", "type": "CC", "weight": 30, "evalDate": "2026-11-15" }
// GradeSheetRow
{ "studentId": 1, "matricule": "SC20260001", "studentName": "Eric Mbarga", "value": 14.5, "comment": null }
// TranscriptResponse
{ "studentId": 1, "studentName": "...", "matricule": "...", "academicYearLabel": "2026-2027", "levelName": "...",
  "courses": [ { "courseId": 1, "code": "GL101", "title": "...", "semester": 1, "credits": 6, "coefficient": 3.0,
                 "grades": [ {"evaluationTitle": "...", "type": "CC", "weight": 30, "value": 14.5} ],
                 "average": 12.75, "validated": true } ],
  "generalAverage": 12.40, "creditsEarned": 6, "creditsTotal": 26 }
```

## 7. Absences

| Méthode | URL | Accès |
|---|---|---|
| POST | `/api/absences` `{scheduleSlotId, absenceDate, studentIds:[...]}` | ENSEIGNANT (son cours), SCOLARITE |
| GET | `/api/absences?studentId=&courseId=&justified=&page=` | ADMIN, SCOLARITE, ENSEIGNANT |
| PATCH | `/api/absences/{id}/justify` `{justification}` | SCOLARITE |
| DELETE | `/api/absences/{id}` | SCOLARITE, ENSEIGNANT (auteur) |
| GET | `/api/me/absences` | ETUDIANT |

`AbsenceResponse` : `id, studentId, studentName, matricule, scheduleSlotId, courseCode, courseTitle, absenceDate, startTime, endTime, justified, justification`.

## 8. Annonces et notifications

| Méthode | URL | Accès |
|---|---|---|
| GET | `/api/announcements?page=` | 🔑 (filtrées : audience ALL ou rôle de l'utilisateur, non expirées, épinglées d'abord) |
| POST | `/api/announcements` `{title, content, audience, pinned, expiresAt}` | ADMIN, SCOLARITE, ENSEIGNANT |
| PUT / DELETE | `/api/announcements/{id}` | auteur ou ADMIN |
| GET | `/api/me/notifications?page=` | 🔑 |
| GET | `/api/me/notifications/unread-count` | 🔑 → `{count}` |
| PATCH | `/api/me/notifications/{id}/read` | 🔑 |
| PATCH | `/api/me/notifications/read-all` | 🔑 |

`AnnouncementResponse` : `id, title, content, audience, pinned, authorName, publishedAt, expiresAt`.
`NotificationResponse` : `id, type, title, message, link, read, createdAt`.

## 9. Should have : frais, réclamations, documents, vie associative, bibliothèque

| Méthode | URL | Accès |
|---|---|---|
| GET/POST/PUT/DELETE | `/api/fees` (`?academicYearId=&levelId=`) | lecture 🔑, écriture ADMIN, SCOLARITE |
| POST | `/api/payments` `{enrollmentId, amount, method, reference}` | SCOLARITE |
| GET | `/api/payments?enrollmentId=` | ADMIN, SCOLARITE |
| GET | `/api/me/finance` | ETUDIANT → `{totalDue, totalPaid, balance, currency, fees:[...], payments:[...]}` |
| POST | `/api/claims` `{gradeId?, subject, description}` | ETUDIANT |
| GET | `/api/claims?status=` | SCOLARITE, ADMIN (toutes), ENSEIGNANT (ses matières) |
| PATCH | `/api/claims/{id}` `{status, response}` | SCOLARITE, ENSEIGNANT, ADMIN |
| GET | `/api/me/claims` | ETUDIANT |
| POST | `/api/document-requests` `{type, comment}` | ETUDIANT |
| GET | `/api/document-requests?status=` | SCOLARITE, ADMIN |
| PATCH | `/api/document-requests/{id}/status` `{status}` | SCOLARITE, ADMIN |
| GET | `/api/me/document-requests` | ETUDIANT |
| GET | `/api/events?upcoming=true` | 🔑 (`registeredCount`, `registered` pour l'utilisateur courant) |
| POST/PUT/DELETE | `/api/events` | ADMIN, SCOLARITE |
| POST / DELETE | `/api/events/{id}/registration` | 🔑 (409 si complet) |
| GET | `/api/clubs` | 🔑 (`memberCount`, `member`) |
| POST/PUT/DELETE | `/api/clubs` | ADMIN |
| POST / DELETE | `/api/clubs/{id}/membership` | ETUDIANT |
| GET | `/api/books?search=&page=` | 🔑 |
| POST/PUT/DELETE | `/api/books` | ADMIN, SCOLARITE |
| POST | `/api/loans` `{bookId, userId, dueAt?}` (défaut : +14 j) | SCOLARITE, ADMIN → 409 si plus d'exemplaire |
| PATCH | `/api/loans/{id}/return` | SCOLARITE, ADMIN |
| GET | `/api/loans?active=true` | SCOLARITE, ADMIN |
| GET | `/api/me/loans` | 🔑 |

## 10. E-mails Brevo (déclenchés par le backend)

| Modèle | Déclencheur | Contenu |
|---|---|---|
| `WELCOME` | `POST /api/public/register` | Bienvenue, dossier en attente de validation |
| `LOGIN_ALERT` | `POST /api/auth/login-event` (nouvelle session `sid`) | Date, heure, appareil, IP ; « ce n'était pas vous ? » |
| `ACCOUNT_CREATED` | `POST /api/users` | Compte créé par l'admin ; lien Keycloak pour définir le mot de passe |
| `ENROLLMENT_VALIDATED` | `PATCH /api/enrollments/{id}/validate` | Matricule attribué |

Sans `BREVO_API_KEY` (développement), l'e-mail est journalisé (`email_log.status = SKIPPED`) au lieu d'être envoyé.
