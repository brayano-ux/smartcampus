# =============================================================================
#  Keycloak de production (Render) — image optimisée, base PostgreSQL (Neon)
#  Build : docker build -t smartcampus-keycloak ./keycloak
# =============================================================================
ARG KEYCLOAK_VERSION=26.4

FROM quay.io/keycloak/keycloak:${KEYCLOAK_VERSION} AS builder
ENV KC_DB=postgres \
    KC_HEALTH_ENABLED=true \
    KC_METRICS_ENABLED=false
WORKDIR /opt/keycloak
RUN /opt/keycloak/bin/kc.sh build

FROM quay.io/keycloak/keycloak:${KEYCLOAK_VERSION}
COPY --from=builder /opt/keycloak/ /opt/keycloak/
# Realm importé au premier démarrage (ignoré s'il existe déjà)
COPY realm/smartcampus-realm.json /opt/keycloak/data/import/smartcampus-realm.json

# Render termine le TLS devant le conteneur : HTTP en interne + en-têtes X-Forwarded-*
ENV KC_DB=postgres \
    KC_HTTP_ENABLED=true \
    KC_HTTP_PORT=8080 \
    KC_PROXY_HEADERS=xforwarded \
    KC_HOSTNAME_STRICT=true

# Variables à définir dans Render :
#   KC_HOSTNAME                 https://smartcampus-auth.onrender.com
#   KC_DB_URL                   jdbc:postgresql://<host-neon>/keycloak?sslmode=require
#   KC_DB_USERNAME / KC_DB_PASSWORD
#   KC_BOOTSTRAP_ADMIN_USERNAME / KC_BOOTSTRAP_ADMIN_PASSWORD   (1er démarrage)
#   FRONTEND_URL, KC_BACKEND_CLIENT_SECRET, BREVO_SENDER_EMAIL, BREVO_SMTP_LOGIN, BREVO_SMTP_PASSWORD
EXPOSE 8080
ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]
CMD ["start", "--optimized", "--import-realm"]
