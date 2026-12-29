import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { SILENT_ERRORS, errorMessage, problemOf } from '../http/api.utils';
import { ToastService } from '../services/toast.service';

/**
 * Transforme les erreurs HTTP (ProblemDetail RFC 7807) en toasts lisibles.
 * Les requêtes marquées `silent()` sont laissées au composant appelant.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !req.context.get(SILENT_ERRORS)) {
        const problem = problemOf(error);
        const message = errorMessage(error);
        switch (error.status) {
          case 401:
            toast.warning('Session expirée', message);
            break;
          case 403:
            toast.error('Accès refusé', message);
            break;
          case 400: {
            const fieldErrors = problem?.errors ? Object.values(problem.errors).join(' · ') : '';
            toast.error(problem?.title ?? 'Données invalides', fieldErrors || message);
            break;
          }
          case 404:
            toast.error('Introuvable', message);
            break;
          case 409:
            toast.error(problem?.title ?? 'Conflit', message);
            break;
          default:
            toast.error(error.status === 0 ? 'Serveur injoignable' : 'Erreur', message);
        }
      }
      return throwError(() => error);
    }),
  );
};
