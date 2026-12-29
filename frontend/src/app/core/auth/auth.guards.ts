import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models';
import { AuthService } from './auth.service';

/**
 * Exige une session Keycloak. Si absente, redirige vers la page de connexion Keycloak
 * puis revient sur l'URL demandée. Initialise ensuite la session applicative
 * (login-event + /api/me).
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.authenticated()) {
    await auth.login(state.url);
    return false;
  }

  try {
    const me = await auth.ensureSession();
    if (me && !me.active && state.url !== '/app/acces-refuse') {
      return router.parseUrl('/app/acces-refuse');
    }
  } catch {
    // Profil indisponible (API hors ligne) : on laisse entrer, l'écran affichera l'erreur.
  }
  return true;
};

/** Restreint une route aux rôles indiqués (realm roles du jeton). */
export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.hasRole(...roles) ? true : router.parseUrl('/app/acces-refuse');
  };
}

/** Page publique : un utilisateur déjà connecté est envoyé vers son tableau de bord. */
export const guestOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.authenticated() ? router.parseUrl('/app') : true;
};
