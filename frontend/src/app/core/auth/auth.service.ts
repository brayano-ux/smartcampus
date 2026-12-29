import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { KEYCLOAK_EVENT_SIGNAL, KeycloakEventType } from 'keycloak-angular';
import Keycloak from 'keycloak-js';
import { firstValueFrom } from 'rxjs';
import { api } from '../http/api.utils';
import { ALL_ROLES, MeResponse, Role } from '../models';

const LOGIN_EVENT_KEY = 'sc.login-event.sid';

/** Ordre de priorité pour déterminer le rôle « principal » à partir du jeton. */
const ROLE_PRIORITY: Role[] = ['ADMIN', 'SCOLARITE', 'ENSEIGNANT', 'ETUDIANT'];

/**
 * Façade d'authentification autour de keycloak-js (initialisé par keycloak-angular).
 * - expose l'état sous forme de signals ;
 * - envoie POST /api/auth/login-event une seule fois par session Keycloak (claim sid) ;
 * - charge le profil applicatif GET /api/me.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(Keycloak);
  private readonly http = inject(HttpClient);
  private readonly keycloakEvent = inject(KEYCLOAK_EVENT_SIGNAL);

  readonly authenticated = signal<boolean>(!!this.keycloak.authenticated);
  readonly tokenRoles = signal<Role[]>(this.readRoles());
  readonly me = signal<MeResponse | null>(null);

  /** Rôle principal : celui du profil applicatif, sinon le plus élevé du jeton. */
  readonly role = computed<Role | null>(
    () => this.me()?.role ?? ROLE_PRIORITY.find((r) => this.tokenRoles().includes(r)) ?? null,
  );

  readonly displayName = computed(() => {
    const me = this.me();
    if (me) return `${me.firstName} ${me.lastName}`.trim();
    const parsed = this.keycloak.tokenParsed as Record<string, string> | undefined;
    return parsed?.['name'] ?? parsed?.['preferred_username'] ?? '';
  });

  readonly initials = computed(() =>
    this.displayName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join(''),
  );

  private sessionPromise: Promise<MeResponse | null> | null = null;

  constructor() {
    effect(() => {
      const event = this.keycloakEvent();
      switch (event.type) {
        case KeycloakEventType.Ready:
        case KeycloakEventType.AuthSuccess:
        case KeycloakEventType.AuthRefreshSuccess:
          this.authenticated.set(!!this.keycloak.authenticated);
          this.tokenRoles.set(this.readRoles());
          break;
        case KeycloakEventType.AuthRefreshError:
        case KeycloakEventType.AuthLogout:
          this.authenticated.set(false);
          this.me.set(null);
          this.sessionPromise = null;
          break;
        case KeycloakEventType.TokenExpired:
          this.keycloak.updateToken(30).catch(() => this.login());
          break;
      }
    });
  }

  hasRole(...roles: Role[]): boolean {
    const current = this.tokenRoles();
    return roles.some((r) => current.includes(r));
  }

  login(redirectPath?: string): Promise<void> {
    const redirectUri = window.location.origin + (redirectPath ?? '/app');
    return this.keycloak.login({ redirectUri });
  }

  logout(): Promise<void> {
    sessionStorage.removeItem(LOGIN_EVENT_KEY);
    return this.keycloak.logout({ redirectUri: window.location.origin + '/' });
  }

  /** URL de la page « Mon compte » Keycloak (changement de mot de passe, sessions…). */
  accountUrl(): string {
    return this.keycloak.createAccountUrl();
  }

  /**
   * Initialise la session applicative (une seule fois) :
   * login-event (une fois par sid) puis chargement du profil.
   */
  ensureSession(): Promise<MeResponse | null> {
    if (!this.keycloak.authenticated) return Promise.resolve(null);
    this.sessionPromise ??= this.initSession().catch((err) => {
      this.sessionPromise = null;
      throw err;
    });
    return this.sessionPromise;
  }

  /** Recharge le profil (après modification). */
  async reloadMe(): Promise<MeResponse> {
    const me = await firstValueFrom(this.http.get<MeResponse>(api('/me')));
    this.me.set(me);
    return me;
  }

  private async initSession(): Promise<MeResponse | null> {
    const sid = (this.keycloak.tokenParsed as Record<string, unknown> | undefined)?.['sid'] as string | undefined;
    const sessionKey = sid ?? this.keycloak.subject ?? 'unknown';
    if (sessionStorage.getItem(LOGIN_EVENT_KEY) !== sessionKey) {
      try {
        await firstValueFrom(this.http.post<void>(api('/auth/login-event'), null));
        sessionStorage.setItem(LOGIN_EVENT_KEY, sessionKey);
      } catch {
        // L'alerte de connexion n'est pas bloquante pour l'utilisateur.
      }
    }
    return this.reloadMe();
  }

  private readRoles(): Role[] {
    const roles = this.keycloak.realmAccess?.roles ?? [];
    return ALL_ROLES.filter((r) => roles.includes(r));
  }
}
