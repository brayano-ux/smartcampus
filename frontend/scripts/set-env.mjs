// Génère src/environments/environment.prod.ts à partir des variables d'environnement.
// Utilisé par `npm run build:vercel` (Vercel) et par le Dockerfile (build args).
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(root, 'src/environments/environment.prod.ts');

const defaults = {
  API_URL: 'http://localhost:8080/api',
  KEYCLOAK_URL: 'http://localhost:8180',
  KEYCLOAK_REALM: 'smartcampus',
  KEYCLOAK_CLIENT_ID: 'smartcampus-frontend',
};

const values = {};
for (const [key, fallback] of Object.entries(defaults)) {
  const value = (process.env[key] ?? '').trim();
  if (!value) {
    console.warn(`[set-env] ${key} non défini, valeur par défaut utilisée : ${fallback}`);
  }
  values[key] = (value || fallback).replace(/\/+$/, '');
}

const content = `/**
 * Configuration de production.
 * Ce fichier est réécrit au moment du build par \`scripts/set-env.mjs\`
 * à partir des variables d'environnement (Vercel / Docker) :
 * API_URL, KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID.
 * Les valeurs commitées sont les valeurs par défaut (développement local).
 */
export const environment = {
  production: true,
  apiUrl: ${JSON.stringify(values.API_URL)},
  keycloak: {
    url: ${JSON.stringify(values.KEYCLOAK_URL)},
    realm: ${JSON.stringify(values.KEYCLOAK_REALM)},
    clientId: ${JSON.stringify(values.KEYCLOAK_CLIENT_ID)},
  },
};
`;

writeFileSync(target, content, 'utf8');
console.log(`[set-env] ${target} généré (API_URL=${values.API_URL}, KEYCLOAK_URL=${values.KEYCLOAK_URL})`);
