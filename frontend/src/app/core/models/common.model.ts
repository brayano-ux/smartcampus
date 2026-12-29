/** Rôles Keycloak (realm roles). */
export type Role = 'ADMIN' | 'SCOLARITE' | 'ENSEIGNANT' | 'ETUDIANT';

export const ALL_ROLES: Role[] = ['ADMIN', 'SCOLARITE', 'ENSEIGNANT', 'ETUDIANT'];

/** Réponse paginée standard de l'API. */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Erreur RFC 7807 renvoyée par l'API. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string>;
}

export interface PageQuery {
  page?: number;
  size?: number;
  sort?: string;
}

export type Gender = 'M' | 'F';
