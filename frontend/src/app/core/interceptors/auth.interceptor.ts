import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import Keycloak from 'keycloak-js';
import { from, switchMap } from 'rxjs';
import { API_URL } from '../http/api.utils';

/** Validité minimale (secondes) exigée avant chaque appel API. */
const MIN_VALIDITY = 30;

/**
 * Ajoute « Authorization: Bearer <token> » uniquement aux appels de l'API SmartCampus
 * (jamais aux domaines tiers ni aux endpoints publics), après rafraîchissement du jeton si besoin.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isApi = req.url.startsWith(API_URL);
  const isPublic = req.url.startsWith(`${API_URL}/public/`);
  const keycloak = inject(Keycloak);

  if (!isApi || isPublic || !keycloak.authenticated) {
    return next(req);
  }

  return from(
    keycloak.updateToken(MIN_VALIDITY).catch(() => {
      // Refresh token expiré (> 30 jours) : retour à la page de connexion.
      void keycloak.login({ redirectUri: window.location.href });
      return false;
    }),
  ).pipe(
    switchMap(() =>
      next(keycloak.token ? req.clone({ setHeaders: { Authorization: `Bearer ${keycloak.token}` } }) : req),
    ),
  );
};
