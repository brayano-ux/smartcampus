/**
 * Configuration de production.
 * Ce fichier est réécrit au moment du build par `scripts/set-env.mjs`
 * à partir des variables d'environnement (Vercel / Docker) :
 * API_URL, KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID.
 * Les valeurs commitées sont les valeurs par défaut (développement local).
 */
export const environment = {
  production: true,
  apiUrl: "http://localhost:8080/api",
  keycloak: {
    url: "http://localhost:8180",
    realm: "smartcampus",
    clientId: "smartcampus-frontend",
  },
};
