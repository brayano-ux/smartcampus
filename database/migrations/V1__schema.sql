-- =============================================================================
--  SmartCampus — Schéma de la base de données (PostgreSQL 15+ / Neon)
--  Migration Flyway V1 : ne jamais modifier une fois appliquée en production.
--  Toute évolution = nouveau fichier V{n}__description.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Utilisateurs (identité gérée par Keycloak, profil applicatif ici)
-- -----------------------------------------------------------------------------
CREATE TABLE app_user (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    keycloak_id   UUID         NOT NULL UNIQUE,
    email         VARCHAR(150) NOT NULL UNIQUE,
    first_name    VARCHAR(80)  NOT NULL,
    last_name     VARCHAR(80)  NOT NULL,
    phone         VARCHAR(30),
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN','SCOLARITE','ENSEIGNANT','ETUDIANT')),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE login_event (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    session_id  VARCHAR(100) NOT NULL UNIQUE,          -- claim "sid" du jeton Keycloak
    ip_address  VARCHAR(64),
    user_agent  VARCHAR(400),
    logged_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_login_event_user ON login_event(user_id, logged_at DESC);

CREATE TABLE email_log (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipient   VARCHAR(150) NOT NULL,
    template    VARCHAR(50)  NOT NULL,                  -- WELCOME, LOGIN_ALERT, ...
    subject     VARCHAR(200) NOT NULL,
    status      VARCHAR(10)  NOT NULL CHECK (status IN ('SENT','FAILED','SKIPPED')),
    error       TEXT,
    sent_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Structure académique
-- -----------------------------------------------------------------------------
CREATE TABLE department (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code         VARCHAR(20)  NOT NULL UNIQUE,
    name         VARCHAR(150) NOT NULL,
    description  TEXT,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE teacher (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        BIGINT      NOT NULL UNIQUE REFERENCES app_user(id) ON DELETE CASCADE,
    staff_number   VARCHAR(30) NOT NULL UNIQUE,
    grade          VARCHAR(60),                          -- Assistant, Chargé de cours, Professeur...
    specialty      VARCHAR(120),
    department_id  BIGINT      REFERENCES department(id) ON DELETE SET NULL
);

ALTER TABLE department ADD COLUMN head_teacher_id BIGINT REFERENCES teacher(id) ON DELETE SET NULL;

CREATE TABLE program (                                   -- filière
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code            VARCHAR(20)  NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    degree_type     VARCHAR(20)  NOT NULL CHECK (degree_type IN ('LICENCE','MASTER','DOCTORAT','BTS','DUT')),
    duration_years  SMALLINT     NOT NULL CHECK (duration_years BETWEEN 1 AND 8),
    department_id   BIGINT       NOT NULL REFERENCES department(id) ON DELETE RESTRICT
);

CREATE TABLE level (                                     -- niveau d'une filière (L1, L2, M1...)
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        VARCHAR(20)  NOT NULL,
    name        VARCHAR(100) NOT NULL,
    year_order  SMALLINT     NOT NULL CHECK (year_order >= 1),
    program_id  BIGINT       NOT NULL REFERENCES program(id) ON DELETE CASCADE,
    UNIQUE (program_id, code)
);

CREATE TABLE academic_year (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    label       VARCHAR(20) NOT NULL UNIQUE,             -- "2026-2027"
    start_date  DATE        NOT NULL,
    end_date    DATE        NOT NULL,
    current     BOOLEAN     NOT NULL DEFAULT FALSE,
    CHECK (end_date > start_date)
);
-- Une seule année courante
CREATE UNIQUE INDEX uq_academic_year_current ON academic_year(current) WHERE current;

CREATE TABLE course (                                    -- matière / UE
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code         VARCHAR(20)  NOT NULL UNIQUE,
    title        VARCHAR(150) NOT NULL,
    credits      SMALLINT     NOT NULL CHECK (credits > 0),
    coefficient  NUMERIC(4,2) NOT NULL DEFAULT 1 CHECK (coefficient > 0),
    hours        SMALLINT     NOT NULL DEFAULT 0 CHECK (hours >= 0),
    semester     SMALLINT     NOT NULL CHECK (semester IN (1, 2)),
    level_id     BIGINT       NOT NULL REFERENCES level(id) ON DELETE RESTRICT,
    teacher_id   BIGINT       REFERENCES teacher(id) ON DELETE SET NULL
);
CREATE INDEX idx_course_level   ON course(level_id);
CREATE INDEX idx_course_teacher ON course(teacher_id);

CREATE TABLE room (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code      VARCHAR(20)  NOT NULL UNIQUE,
    name      VARCHAR(100) NOT NULL,
    building  VARCHAR(100),
    capacity  INTEGER      NOT NULL CHECK (capacity > 0),
    type      VARCHAR(10)  NOT NULL DEFAULT 'SALLE' CHECK (type IN ('AMPHI','SALLE','LABO'))
);

-- -----------------------------------------------------------------------------
-- Étudiants et inscriptions
-- -----------------------------------------------------------------------------
CREATE TABLE student (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT      NOT NULL UNIQUE REFERENCES app_user(id) ON DELETE CASCADE,
    matricule       VARCHAR(20) UNIQUE,                  -- attribué à la 1re validation
    birth_date      DATE,
    birth_place     VARCHAR(100),
    gender          CHAR(1)     CHECK (gender IN ('M','F')),
    address         VARCHAR(255),
    guardian_name   VARCHAR(150),
    guardian_phone  VARCHAR(30)
);

CREATE TABLE enrollment (                                -- inscription administrative annuelle
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id        BIGINT            NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    academic_year_id  BIGINT            NOT NULL REFERENCES academic_year(id) ON DELETE RESTRICT,
    level_id          BIGINT            NOT NULL REFERENCES level(id) ON DELETE RESTRICT,
    status            VARCHAR(20)       NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','VALIDATED','REJECTED')),
    rejection_reason  VARCHAR(255),
    enrolled_at       TIMESTAMPTZ       NOT NULL DEFAULT now(),
    validated_at      TIMESTAMPTZ,
    validated_by      BIGINT            REFERENCES app_user(id) ON DELETE SET NULL,
    UNIQUE (student_id, academic_year_id)
);
CREATE INDEX idx_enrollment_year_level ON enrollment(academic_year_id, level_id, status);

-- -----------------------------------------------------------------------------
-- Emploi du temps
-- -----------------------------------------------------------------------------
CREATE TABLE schedule_slot (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id         BIGINT       NOT NULL REFERENCES course(id) ON DELETE CASCADE,
    room_id           BIGINT       NOT NULL REFERENCES room(id) ON DELETE RESTRICT,
    academic_year_id  BIGINT       NOT NULL REFERENCES academic_year(id) ON DELETE CASCADE,
    day_of_week       SMALLINT     NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),   -- 1 = lundi
    start_time        TIME         NOT NULL,
    end_time          TIME         NOT NULL,
    session_type      VARCHAR(5)   NOT NULL DEFAULT 'CM' CHECK (session_type IN ('CM','TD','TP')),
    CHECK (end_time > start_time)
);
CREATE INDEX idx_slot_room ON schedule_slot(academic_year_id, room_id, day_of_week);

-- -----------------------------------------------------------------------------
-- Évaluations, notes, absences
-- -----------------------------------------------------------------------------
CREATE TABLE evaluation (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id         BIGINT          NOT NULL REFERENCES course(id) ON DELETE CASCADE,
    academic_year_id  BIGINT          NOT NULL REFERENCES academic_year(id) ON DELETE CASCADE,
    title             VARCHAR(120)    NOT NULL,
    type              VARCHAR(20)     NOT NULL CHECK (type IN ('CC','TP','EXAM','RATTRAPAGE')),
    weight            NUMERIC(5,2)    NOT NULL CHECK (weight > 0),   -- pondération (ex. 30, 70)
    eval_date         DATE,
    published         BOOLEAN         NOT NULL DEFAULT FALSE        -- visibles par les étudiants
);
CREATE INDEX idx_evaluation_course ON evaluation(course_id, academic_year_id);

CREATE TABLE grade (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evaluation_id  BIGINT       NOT NULL REFERENCES evaluation(id) ON DELETE CASCADE,
    student_id     BIGINT       NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    value          NUMERIC(4,2) NOT NULL CHECK (value BETWEEN 0 AND 20),
    comment        VARCHAR(255),
    entered_by     BIGINT       REFERENCES app_user(id) ON DELETE SET NULL,
    entered_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (evaluation_id, student_id)
);
CREATE INDEX idx_grade_student ON grade(student_id);

CREATE TABLE absence (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id        BIGINT      NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    schedule_slot_id  BIGINT      NOT NULL REFERENCES schedule_slot(id) ON DELETE CASCADE,
    absence_date      DATE        NOT NULL,
    justified         BOOLEAN     NOT NULL DEFAULT FALSE,
    justification     VARCHAR(255),
    recorded_by       BIGINT      REFERENCES app_user(id) ON DELETE SET NULL,
    recorded_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (student_id, schedule_slot_id, absence_date)
);
CREATE INDEX idx_absence_student ON absence(student_id, absence_date DESC);

-- -----------------------------------------------------------------------------
-- Communication
-- -----------------------------------------------------------------------------
CREATE TABLE announcement (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title         VARCHAR(200)    NOT NULL,
    content       TEXT            NOT NULL,
    audience      VARCHAR(20)     NOT NULL DEFAULT 'ALL' CHECK (audience IN ('ALL','ADMIN','SCOLARITE','ENSEIGNANT','ETUDIANT')),
    pinned        BOOLEAN         NOT NULL DEFAULT FALSE,
    author_id     BIGINT          REFERENCES app_user(id) ON DELETE SET NULL,
    published_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),
    expires_at    TIMESTAMPTZ
);
CREATE INDEX idx_announcement_pub ON announcement(published_at DESC);

CREATE TABLE notification (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT            NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    type        VARCHAR(20)       NOT NULL DEFAULT 'INFO' CHECK (type IN ('INFO','GRADE','ENROLLMENT','ABSENCE','PAYMENT','CLAIM','DOCUMENT','EVENT')),
    title       VARCHAR(200)      NOT NULL,
    message     VARCHAR(500)      NOT NULL,
    link        VARCHAR(200),                           -- route Angular, ex. /grades
    read        BOOLEAN           NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ       NOT NULL DEFAULT now()
);
CREATE INDEX idx_notification_user ON notification(user_id, read, created_at DESC);

-- -----------------------------------------------------------------------------
-- SHOULD HAVE : frais, réclamations, documents, événements, clubs, bibliothèque
-- -----------------------------------------------------------------------------
CREATE TABLE tuition_fee (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    academic_year_id  BIGINT        NOT NULL REFERENCES academic_year(id) ON DELETE CASCADE,
    level_id          BIGINT        NOT NULL REFERENCES level(id) ON DELETE CASCADE,
    label             VARCHAR(120)  NOT NULL,
    amount            NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    currency          CHAR(3)       NOT NULL DEFAULT 'XAF',
    UNIQUE (academic_year_id, level_id, label)
);

CREATE TABLE payment (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    enrollment_id  BIGINT         NOT NULL REFERENCES enrollment(id) ON DELETE CASCADE,
    amount         NUMERIC(12,2)  NOT NULL CHECK (amount > 0),
    method         VARCHAR(20)    NOT NULL CHECK (method IN ('CASH','MOBILE_MONEY','BANK_TRANSFER','CHEQUE')),
    reference      VARCHAR(60)    UNIQUE,                -- n° de reçu / transaction
    paid_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
    recorded_by    BIGINT         REFERENCES app_user(id) ON DELETE SET NULL
);
CREATE INDEX idx_payment_enrollment ON payment(enrollment_id);

CREATE TABLE claim (                                     -- réclamation sur une note
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id   BIGINT       NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    grade_id     BIGINT       REFERENCES grade(id) ON DELETE SET NULL,
    subject      VARCHAR(200) NOT NULL,
    description  TEXT         NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_PROGRESS','ACCEPTED','REJECTED')),
    response     TEXT,
    handled_by   BIGINT       REFERENCES app_user(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE document_request (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id    BIGINT          NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    type          VARCHAR(30)     NOT NULL CHECK (type IN ('ATTESTATION_INSCRIPTION','RELEVE_NOTES','CERTIFICAT_SCOLARITE')),
    status        VARCHAR(20)     NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED','IN_PROGRESS','READY','DELIVERED','REJECTED')),
    comment       VARCHAR(255),
    requested_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),
    processed_at  TIMESTAMPTZ,
    processed_by  BIGINT          REFERENCES app_user(id) ON DELETE SET NULL
);

CREATE TABLE club (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(120) NOT NULL UNIQUE,
    description   TEXT,
    president_id  BIGINT       REFERENCES student(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE club_membership (
    club_id     BIGINT      NOT NULL REFERENCES club(id) ON DELETE CASCADE,
    student_id  BIGINT      NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (club_id, student_id)
);

CREATE TABLE campus_event (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title         VARCHAR(200) NOT NULL,
    description   TEXT,
    location      VARCHAR(150),
    start_at      TIMESTAMPTZ  NOT NULL,
    end_at        TIMESTAMPTZ  NOT NULL,
    capacity      INTEGER      CHECK (capacity IS NULL OR capacity > 0),
    club_id       BIGINT       REFERENCES club(id) ON DELETE SET NULL,
    organizer_id  BIGINT       REFERENCES app_user(id) ON DELETE SET NULL,
    CHECK (end_at > start_at)
);

CREATE TABLE event_registration (
    event_id       BIGINT      NOT NULL REFERENCES campus_event(id) ON DELETE CASCADE,
    user_id        BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    registered_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (event_id, user_id)
);

CREATE TABLE book (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    isbn              VARCHAR(20)  UNIQUE,
    title             VARCHAR(200) NOT NULL,
    author            VARCHAR(150) NOT NULL,
    publisher         VARCHAR(120),
    publication_year  SMALLINT,
    copies_total      INTEGER      NOT NULL DEFAULT 1 CHECK (copies_total >= 0),
    copies_available  INTEGER      NOT NULL DEFAULT 1 CHECK (copies_available >= 0),
    CHECK (copies_available <= copies_total)
);

CREATE TABLE loan (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id      BIGINT      NOT NULL REFERENCES book(id) ON DELETE RESTRICT,
    user_id      BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    borrowed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_at       TIMESTAMPTZ NOT NULL,
    returned_at  TIMESTAMPTZ
);
CREATE INDEX idx_loan_user ON loan(user_id, returned_at);
