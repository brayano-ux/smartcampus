# syntax=docker/dockerfile:1
# =============================================================================
#  SmartCampus — image unique (frontend Angular + API Spring Boot) pour Render
#
#  1. Build Angular (API appelée en relatif sur /api, même origine)
#  2. Build Maven : le build Angular est embarqué dans le jar (classpath:/static)
#  3. Image d'exécution JRE : Spring Boot sert l'API (/api) ET l'application (/)
#
#  Render transmet les variables d'environnement du service comme build args :
#  KEYCLOAK_SERVER_URL (URL publique de Keycloak) est donc lue au build du frontend.
#
#  Local :  docker build -t smartcampus --build-arg KEYCLOAK_SERVER_URL=http://localhost:8180 .
# =============================================================================

# ---------------------------------------------------------------- 1. Frontend
FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

ARG KEYCLOAK_SERVER_URL=http://localhost:8180
ARG KEYCLOAK_REALM=smartcampus
ARG KEYCLOAK_FRONTEND_CLIENT_ID=smartcampus-frontend
ENV API_URL=/api \
    KEYCLOAK_URL=$KEYCLOAK_SERVER_URL \
    KEYCLOAK_REALM=$KEYCLOAK_REALM \
    KEYCLOAK_CLIENT_ID=$KEYCLOAK_FRONTEND_CLIENT_ID \
    NG_CLI_ANALYTICS=false

COPY frontend/ ./
RUN npm run build:vercel

# ---------------------------------------------------------------- 2. Backend
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /workspace
COPY backend/pom.xml backend/pom.xml
RUN mvn -f backend/pom.xml -B -q dependency:go-offline
COPY database/ database/
COPY backend/src backend/src
COPY --from=web /web/dist/smartcampus-web/browser/ backend/src/main/resources/static/
RUN mvn -f backend/pom.xml -B -q -DskipTests package \
 && cp backend/target/smartcampus-api-*.jar /workspace/app.jar

# ---------------------------------------------------------------- 3. Exécution
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S spring && adduser -S spring -G spring
COPY --from=api /workspace/app.jar app.jar
USER spring:spring
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseG1GC"
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-8080}/actuator/health || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
