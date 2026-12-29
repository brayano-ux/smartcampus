import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { AnnouncementRequest, AnnouncementResponse, PageResponse } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class AnnouncementsService {
  private readonly http = inject(HttpClient);

  /** Annonces visibles par l'utilisateur (audience ALL ou son rôle, non expirées, épinglées d'abord). */
  list(page = 0, size = 10): Observable<PageResponse<AnnouncementResponse>> {
    return this.http.get<PageResponse<AnnouncementResponse>>(api('/announcements'), { params: toParams({ page, size }) });
  }

  save(body: AnnouncementRequest, id?: number): Observable<AnnouncementResponse> {
    return id
      ? this.http.put<AnnouncementResponse>(api(`/announcements/${id}`), body)
      : this.http.post<AnnouncementResponse>(api('/announcements'), body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(api(`/announcements/${id}`));
  }
}
