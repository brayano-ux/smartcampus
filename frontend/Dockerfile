# syntax=docker/dockerfile:1
# =============================================================================
#  SmartCampus — frontend Angular
#  Étape 1 : build Node 22 · Étape 2 : service statique nginx (SPA)
#  docker build -t smartcampus-web --build-arg API_URL=https://api.exemple.com/api .
# =============================================================================

FROM node:22-alpine AS build
WORKDIR /app

# Dépendances (couche mise en cache tant que package*.json ne change pas)
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Configuration injectée au build (valeurs locales par défaut)
ARG API_URL=http://localhost:8080/api
ARG KEYCLOAK_URL=http://localhost:8180
ARG KEYCLOAK_REALM=smartcampus
ARG KEYCLOAK_CLIENT_ID=smartcampus-frontend
ENV API_URL=$API_URL \
    KEYCLOAK_URL=$KEYCLOAK_URL \
    KEYCLOAK_REALM=$KEYCLOAK_REALM \
    KEYCLOAK_CLIENT_ID=$KEYCLOAK_CLIENT_ID \
    NG_CLI_ANALYTICS=false

COPY . .
RUN npm run build:vercel

# -----------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/smartcampus-web/browser /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
