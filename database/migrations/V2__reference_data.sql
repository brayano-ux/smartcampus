-- =============================================================================
--  SmartCampus — Données de référence (appliquées dans tous les environnements)
--  Les comptes utilisateurs ne sont PAS créés ici : ils viennent de Keycloak.
-- =============================================================================

INSERT INTO academic_year (label, start_date, end_date, current) VALUES
    ('2025-2026', DATE '2025-10-01', DATE '2026-07-31', FALSE),
    ('2026-2027', DATE '2026-10-01', DATE '2027-07-31', TRUE);

INSERT INTO department (code, name, description) VALUES
    ('INFO', 'Informatique',            'Génie logiciel, réseaux, données'),
    ('GEST', 'Gestion et Économie',     'Comptabilité, finance, management'),
    ('DROIT','Droit et Sciences politiques', 'Droit privé et public');

INSERT INTO program (code, name, degree_type, duration_years, department_id) VALUES
    ('LIC-GL',  'Licence Génie Logiciel',        'LICENCE', 3, (SELECT id FROM department WHERE code = 'INFO')),
    ('MAS-DS',  'Master Science des Données',    'MASTER',  2, (SELECT id FROM department WHERE code = 'INFO')),
    ('LIC-CF',  'Licence Comptabilité-Finance',  'LICENCE', 3, (SELECT id FROM department WHERE code = 'GEST')),
    ('LIC-DP',  'Licence Droit Privé',           'LICENCE', 3, (SELECT id FROM department WHERE code = 'DROIT'));

-- Niveaux : L1..L3 pour les licences, M1..M2 pour le master
INSERT INTO level (code, name, year_order, program_id)
SELECT 'L' || n, 'Licence ' || n, n, p.id
FROM program p CROSS JOIN generate_series(1, 3) AS n
WHERE p.degree_type = 'LICENCE';

INSERT INTO level (code, name, year_order, program_id)
SELECT 'M' || n, 'Master ' || n, n, p.id
FROM program p CROSS JOIN generate_series(1, 2) AS n
WHERE p.degree_type = 'MASTER';

INSERT INTO room (code, name, building, capacity, type) VALUES
    ('AMPHI-A', 'Amphithéâtre A',      'Bâtiment A', 400, 'AMPHI'),
    ('AMPHI-B', 'Amphithéâtre B',      'Bâtiment A', 250, 'AMPHI'),
    ('S101',    'Salle 101',           'Bâtiment B',  60, 'SALLE'),
    ('S102',    'Salle 102',           'Bâtiment B',  60, 'SALLE'),
    ('LAB-1',   'Laboratoire info 1',  'Bâtiment C',  35, 'LABO'),
    ('LAB-2',   'Laboratoire info 2',  'Bâtiment C',  35, 'LABO');

-- Frais de scolarité de l'année courante (XAF)
INSERT INTO tuition_fee (academic_year_id, level_id, label, amount)
SELECT ay.id, l.id, 'Frais de scolarité',
       CASE WHEN l.code LIKE 'M%' THEN 450000 ELSE 300000 END
FROM level l CROSS JOIN academic_year ay
WHERE ay.current;

INSERT INTO tuition_fee (academic_year_id, level_id, label, amount)
SELECT ay.id, l.id, 'Frais d''inscription', 50000
FROM level l CROSS JOIN academic_year ay
WHERE ay.current;
