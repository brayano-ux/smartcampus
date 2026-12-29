-- Exécuté une seule fois par l'image postgres au premier démarrage (dev local).
-- Keycloak utilise sa propre base, séparée des données métier.
CREATE DATABASE keycloak;
