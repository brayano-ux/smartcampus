-- =============================================================================
--  SmartCampus — Données de DÉMONSTRATION (profil "dev" uniquement, jamais en prod)
--  Migration Flyway répétable : idempotente (ON CONFLICT DO NOTHING).
--  Les UUID correspondent aux utilisateurs de keycloak/dev/smartcampus-users-0.json
-- =============================================================================

INSERT INTO app_user (keycloak_id, email, first_name, last_name, phone, role) VALUES
    ('11111111-1111-1111-1111-111111111111', 'admin@smartcampus.local',      'Alice',  'Admin',     '+237600000001', 'ADMIN'),
    ('22222222-2222-2222-2222-222222222222', 'scolarite@smartcampus.local',  'Samuel', 'Scolarité', '+237600000002', 'SCOLARITE'),
    ('33333333-3333-3333-3333-333333333333', 'enseignant@smartcampus.local', 'Emma',   'Ngono',     '+237600000003', 'ENSEIGNANT'),
    ('44444444-4444-4444-4444-444444444444', 'etudiant@smartcampus.local',   'Eric',   'Mbarga',    '+237600000004', 'ETUDIANT')
ON CONFLICT (keycloak_id) DO NOTHING;

INSERT INTO teacher (user_id, staff_number, grade, specialty, department_id)
SELECT u.id, 'ENS-0001', 'Chargée de cours', 'Génie logiciel', d.id
FROM app_user u, department d
WHERE u.email = 'enseignant@smartcampus.local' AND d.code = 'INFO'
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO student (user_id, matricule, birth_date, birth_place, gender, address)
SELECT u.id, 'SC20260001', DATE '2005-03-14', 'Yaoundé', 'M', 'Quartier Ngoa-Ekellé'
FROM app_user u WHERE u.email = 'etudiant@smartcampus.local'
ON CONFLICT (user_id) DO NOTHING;

-- Matières de L1 Génie Logiciel
INSERT INTO course (code, title, credits, coefficient, hours, semester, level_id, teacher_id)
SELECT c.code, c.title, c.credits, c.coef, c.hours, c.sem, l.id, t.id
FROM (VALUES
        ('GL101', 'Algorithmique et programmation', 6, 3.0, 60, 1),
        ('GL102', 'Bases de données',               5, 2.5, 45, 1),
        ('GL103', 'Mathématiques discrètes',        4, 2.0, 40, 1),
        ('GL201', 'Programmation orientée objet',   6, 3.0, 60, 2),
        ('GL202', 'Développement web',              5, 2.5, 45, 2)
     ) AS c(code, title, credits, coef, hours, sem)
JOIN level l   ON l.code = 'L1' AND l.program_id = (SELECT id FROM program WHERE code = 'LIC-GL')
JOIN teacher t ON t.staff_number = 'ENS-0001'
ON CONFLICT (code) DO NOTHING;

-- Inscription validée de l'étudiant de démo pour l'année courante
INSERT INTO enrollment (student_id, academic_year_id, level_id, status, validated_at, validated_by)
SELECT s.id, ay.id, l.id, 'VALIDATED', now(), (SELECT id FROM app_user WHERE email = 'scolarite@smartcampus.local')
FROM student s
JOIN app_user u ON u.id = s.user_id AND u.email = 'etudiant@smartcampus.local'
JOIN academic_year ay ON ay.current
JOIN level l ON l.code = 'L1' AND l.program_id = (SELECT id FROM program WHERE code = 'LIC-GL')
ON CONFLICT (student_id, academic_year_id) DO NOTHING;

-- Emploi du temps (créé seulement s'il est vide pour l'année courante)
INSERT INTO schedule_slot (course_id, room_id, academic_year_id, day_of_week, start_time, end_time, session_type)
SELECT c.id, r.id, ay.id, s.dow, s.st, s.et, s.typ
FROM (VALUES
        ('GL101', 'AMPHI-A', 1, TIME '08:00', TIME '10:00', 'CM'),
        ('GL101', 'LAB-1',   3, TIME '10:15', TIME '12:15', 'TP'),
        ('GL102', 'AMPHI-B', 2, TIME '08:00', TIME '10:00', 'CM'),
        ('GL102', 'S101',    4, TIME '13:00', TIME '15:00', 'TD'),
        ('GL103', 'S102',    5, TIME '08:00', TIME '10:00', 'CM')
     ) AS s(code, room, dow, st, et, typ)
JOIN course c ON c.code = s.code
JOIN room r   ON r.code = s.room
JOIN academic_year ay ON ay.current
WHERE NOT EXISTS (SELECT 1 FROM schedule_slot x WHERE x.academic_year_id = ay.id);

-- Évaluations et notes
INSERT INTO evaluation (course_id, academic_year_id, title, type, weight, eval_date, published)
SELECT c.id, ay.id, e.title, e.typ, e.weight, e.d, TRUE
FROM (VALUES
        ('GL101', 'Contrôle continu 1', 'CC',   30, DATE '2026-11-15'),
        ('GL101', 'Examen semestre 1',  'EXAM', 70, DATE '2027-01-20'),
        ('GL102', 'Contrôle continu 1', 'CC',   40, DATE '2026-11-20')
     ) AS e(code, title, typ, weight, d)
JOIN course c ON c.code = e.code
JOIN academic_year ay ON ay.current
WHERE NOT EXISTS (SELECT 1 FROM evaluation x WHERE x.course_id = c.id AND x.title = e.title AND x.academic_year_id = ay.id);

INSERT INTO grade (evaluation_id, student_id, value, entered_by)
SELECT ev.id, s.id, g.val, (SELECT id FROM app_user WHERE email = 'enseignant@smartcampus.local')
FROM (VALUES ('GL101', 'Contrôle continu 1', 14.5),
             ('GL101', 'Examen semestre 1',  12.0),
             ('GL102', 'Contrôle continu 1',  9.5)) AS g(code, title, val)
JOIN course c      ON c.code = g.code
JOIN evaluation ev ON ev.course_id = c.id AND ev.title = g.title
JOIN student s     ON s.matricule = 'SC20260001'
ON CONFLICT (evaluation_id, student_id) DO NOTHING;

INSERT INTO announcement (title, content, audience, pinned, author_id)
SELECT 'Bienvenue sur SmartCampus',
       'La plateforme de gestion de la vie universitaire est en ligne. Consultez vos notes, votre emploi du temps et vos annonces ici.',
       'ALL', TRUE, u.id
FROM app_user u
WHERE u.email = 'admin@smartcampus.local'
  AND NOT EXISTS (SELECT 1 FROM announcement WHERE title = 'Bienvenue sur SmartCampus');

INSERT INTO book (isbn, title, author, publisher, publication_year, copies_total, copies_available) VALUES
    ('9782100545261', 'Introduction à l''algorithmique', 'Thomas H. Cormen', 'Dunod', 2010, 5, 5),
    ('9782212141658', 'Apprendre à programmer en Java',  'Claude Delannoy',  'Eyrolles', 2016, 3, 3)
ON CONFLICT (isbn) DO NOTHING;

INSERT INTO club (name, description) VALUES
    ('Club Informatique', 'Hackathons, ateliers de code et veille technologique'),
    ('Club Débat',        'Art oratoire et débats contradictoires')
ON CONFLICT (name) DO NOTHING;
