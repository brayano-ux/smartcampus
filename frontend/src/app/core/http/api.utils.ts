import { HttpContext, HttpContextToken, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ProblemDetail } from '../models';

/** URL de base de l'API REST (ex. http://localhost:8080/api). */
export const API_URL = environment.apiUrl;

/** Construit l'URL complète d'une ressource de l'API. */
export function api(path: string): string {
  return `${API_URL}${path.startsWith('/') ? path : '/' + path}`;
}

/**
 * Quand ce jeton vaut true, l'intercepteur d'erreurs n'affiche pas de toast :
 * le composant gère lui-même l'erreur (ex. 409 à l'inscription, conflit d'emploi du temps).
 */
export const SILENT_ERRORS = new HttpContextToken<boolean>(() => false);

export function silent(): { context: HttpContext } {
  return { context: new HttpContext().set(SILENT_ERRORS, true) };
}

/** Convertit un objet de filtres en HttpParams (ignore null / undefined / ''). */
export function toParams(query: object | null | undefined): HttpParams {
  let params = new HttpParams();
  if (!query) return params;
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    params = params.set(key, String(value));
  }
  return params;
}

/** Extrait le ProblemDetail (RFC 7807) d'une erreur HTTP. */
export function problemOf(error: unknown): ProblemDetail | null {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    return error.error as ProblemDetail;
  }
  return null;
}

/** Message lisible (français) pour une erreur HTTP. */
export function errorMessage(error: unknown, fallback = 'Une erreur inattendue est survenue.'): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  const problem = problemOf(error);
  if (problem?.detail) return problem.detail;
  if (problem?.title && problem.title !== 'Bad Request') return problem.title;
  switch (error.status) {
    case 0:
      return 'Impossible de joindre le serveur. Vérifiez votre connexion.';
    case 400:
      return 'Certaines informations sont invalides.';
    case 401:
      return 'Votre session a expiré. Veuillez vous reconnecter.';
    case 403:
      return "Vous n'avez pas les droits nécessaires pour cette action.";
    case 404:
      return 'Ressource introuvable.';
    case 409:
      return 'Conflit : cette opération entre en conflit avec des données existantes.';
    default:
      return error.status >= 500 ? 'Erreur du serveur. Réessayez dans un instant.' : fallback;
  }
}
