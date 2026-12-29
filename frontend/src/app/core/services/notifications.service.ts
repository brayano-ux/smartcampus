import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { api, silent, toParams } from '../http/api.utils';
import { NotificationResponse, PageResponse, UnreadCount } from '../models';

/** Notifications in-app de l'utilisateur connecté + compteur de non-lues (cloche). */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  readonly unread = signal(0);

  list(page = 0, size = 20): Observable<PageResponse<NotificationResponse>> {
    return this.http.get<PageResponse<NotificationResponse>>(api('/me/notifications'), {
      params: toParams({ page, size, sort: 'createdAt,desc' }),
    });
  }

  refreshUnread(): void {
    // Appel silencieux : le polling ne doit pas inonder l'écran de toasts si l'API est indisponible.
    this.http.get<UnreadCount>(api('/me/notifications/unread-count'), silent()).subscribe({
      next: (r) => this.unread.set(r.count),
      error: () => void 0,
    });
  }

  markRead(id: number): Observable<void> {
    return this.http
      .patch<void>(api(`/me/notifications/${id}/read`), null)
      .pipe(tap(() => this.unread.update((n) => Math.max(0, n - 1))));
  }

  markAllRead(): Observable<void> {
    return this.http.patch<void>(api('/me/notifications/read-all'), null).pipe(tap(() => this.unread.set(0)));
  }
}
