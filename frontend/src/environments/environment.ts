/**
 * Configuration de développement (ng serve / docker compose local).
 */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  keycloak: {
    url: 'http://localhost:8180',
    realm: 'smartcampus',
    clientId: 'smartcampus-frontend',
  },
};
