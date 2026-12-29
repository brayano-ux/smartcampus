# Diagramme de classes — SmartCampus (modèle du domaine)

> Correspond aux entités JPA du backend et aux tables de `database/migrations/V1__schema.sql`.

```mermaid
classDiagram
    direction LR

    class AppUser {
        +Long id
        +UUID keycloakId
        +String email
        +String firstName
        +String lastName
        +String phone
        +UserRole role
        +boolean active
        +Instant createdAt
    }
    class UserRole {
        <<enumeration>>
        ADMIN
        SCOLARITE
        ENSEIGNANT
        ETUDIANT
    }
    class Student {
        +Long id
        +String matricule
        +LocalDate birthDate
        +String birthPlace
        +Gender gender
        +String address
        +String guardianName
        +String guardianPhone
    }
    class Teacher {
        +Long id
        +String staffNumber
        +String grade
        +String specialty
    }
    class Department {
        +Long id
        +String code
        +String name
    }
    class Program {
        +Long id
        +String code
        +String name
        +DegreeType degreeType
        +int durationYears
    }
    class Level {
        +Long id
        +String code
        +String name
        +int yearOrder
    }
    class AcademicYear {
        +Long id
        +String label
        +LocalDate startDate
        +LocalDate endDate
        +boolean current
    }
    class Course {
        +Long id
        +String code
        +String title
        +int credits
        +BigDecimal coefficient
        +int hours
        +int semester
    }
    class Room {
        +Long id
        +String code
        +String name
        +int capacity
        +RoomType type
    }
    class Enrollment {
        +Long id
        +EnrollmentStatus status
        +String rejectionReason
        +Instant enrolledAt
        +Instant validatedAt
        +validate(AppUser by)
        +reject(String reason)
    }
    class ScheduleSlot {
        +Long id
        +int dayOfWeek
        +LocalTime startTime
        +LocalTime endTime
        +SessionType sessionType
        +overlaps(ScheduleSlot other) boolean
    }
    class Evaluation {
        +Long id
        +String title
        +EvaluationType type
        +BigDecimal weight
        +LocalDate evalDate
        +boolean published
    }
    class Grade {
        +Long id
        +BigDecimal value
        +String comment
        +Instant enteredAt
    }
    class Absence {
        +Long id
        +LocalDate absenceDate
        +boolean justified
        +String justification
    }
    class Announcement {
        +Long id
        +String title
        +String content
        +TargetAudience audience
        +boolean pinned
        +Instant publishedAt
        +Instant expiresAt
    }
    class Notification {
        +Long id
        +NotificationType type
        +String title
        +String message
        +boolean read
    }
    class LoginEvent {
        +Long id
        +String sessionId
        +String ipAddress
        +String userAgent
        +Instant loggedAt
    }
    class TuitionFee {
        +Long id
        +String label
        +BigDecimal amount
        +String currency
    }
    class Payment {
        +Long id
        +BigDecimal amount
        +PaymentMethod method
        +String reference
        +Instant paidAt
    }
    class Claim {
        +Long id
        +String subject
        +String description
        +ClaimStatus status
        +String response
    }
    class DocumentRequest {
        +Long id
        +DocumentType type
        +DocumentStatus status
    }
    class Club {
        +Long id
        +String name
        +String description
    }
    class CampusEvent {
        +Long id
        +String title
        +Instant startAt
        +Instant endAt
        +Integer capacity
    }
    class Book {
        +Long id
        +String isbn
        +String title
        +String author
        +int copiesTotal
        +int copiesAvailable
    }
    class Loan {
        +Long id
        +Instant borrowedAt
        +Instant dueAt
        +Instant returnedAt
        +isLate() boolean
    }

    AppUser --> UserRole
    AppUser "1" -- "0..1" Student : profil
    AppUser "1" -- "0..1" Teacher : profil
    AppUser "1" -- "*" LoginEvent
    AppUser "1" -- "*" Notification
    AppUser "1" -- "*" Announcement : auteur

    Department "1" *-- "*" Program
    Department "0..1" -- "*" Teacher : rattachement
    Department "*" --> "0..1" Teacher : chef
    Program "1" *-- "1..*" Level
    Level "1" -- "*" Course
    Teacher "0..1" -- "*" Course : enseigne

    Student "1" -- "*" Enrollment
    Enrollment "*" --> "1" AcademicYear
    Enrollment "*" --> "1" Level

    Course "1" -- "*" ScheduleSlot
    ScheduleSlot "*" --> "1" Room
    ScheduleSlot "*" --> "1" AcademicYear

    Course "1" -- "*" Evaluation
    Evaluation "*" --> "1" AcademicYear
    Evaluation "1" *-- "*" Grade
    Student "1" -- "*" Grade

    Student "1" -- "*" Absence
    Absence "*" --> "1" ScheduleSlot

    TuitionFee "*" --> "1" Level
    TuitionFee "*" --> "1" AcademicYear
    Enrollment "1" -- "*" Payment

    Student "1" -- "*" Claim
    Claim "*" --> "0..1" Grade
    Student "1" -- "*" DocumentRequest

    Club "*" -- "*" Student : membres
    Club "0..1" -- "*" CampusEvent
    CampusEvent "*" -- "*" AppUser : inscrits
    Book "1" -- "*" Loan
    AppUser "1" -- "*" Loan
```

## Notes de conception

- **Identité déléguée à Keycloak** : aucun mot de passe en base. `AppUser.keycloakId` = claim `sub` du JWT.
- **Spécialisation par composition** (`Student`, `Teacher` liés à `AppUser`) plutôt que par héritage JPA : plus simple à faire évoluer et à requêter.
- `Enrollment` est la classe pivot : étudiant × année académique × niveau. Les paiements y sont rattachés.
- Les énumérations sont stockées en `VARCHAR` + `CHECK` (portable, facile à faire évoluer avec Flyway).
