import { EnvironmentProviders } from '@angular/core';
import { AutoRefreshTokenService, UserActivityService, provideKeycloak, withAutoRefreshToken } from 'keycloak-angular';
import { environment } from '../../../environments/environment';

/**
 * Initialise Keycloak avant le démarrage de l'application :
 * - check-sso silencieux (pas de redirection forcée pour les pages publiques) ;
 * - Authorization Code + PKCE S256 ;
 * - rafraîchissement automatique du jeton d'accès (15 min) via le refresh token (30 jours).
 */
export function provideSmartCampusKeycloak(): EnvironmentProviders {
  return provideKeycloak({
    config: {
      url: environment.keycloak.url,
      realm: environment.keycloak.realm,
      clientId: environment.keycloak.clientId,
    },
    initOptions: {
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
      checkLoginIframe: false,
    },
    features: [
      withAutoRefreshToken({
        // La session reste valide 30 jours : on ne déconnecte pas sur inactivité.
        onInactivityTimeout: 'none',
      }),
    ],
    providers: [AutoRefreshTokenService, UserActivityService],
  });
}
