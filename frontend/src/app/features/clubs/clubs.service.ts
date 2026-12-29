import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api } from '../../core/http/api.utils';
import { Club, ClubRequest } from '../../core/models';

/** Clubs et associations (Should have S6). */
@Injectable({ providedIn: 'root' })
export class ClubsService {
  private readonly http = inject(HttpClient);

  list(): Observable<Club[]> {
    return this.http.get<Club[]>(api('/clubs'));
  }

  save(body: ClubRequest, id?: number): Observable<Club> {
    return id ? this.http.put<Club>(api(`/clubs/${id}`), body) : this.http.post<Club>(api('/clubs'), body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(api(`/clubs/${id}`));
  }

  join(id: number): Observable<void> {
    return this.http.post<void>(api(`/clubs/${id}/membership`), null);
  }

  leave(id: number): Observable<void> {
    return this.http.delete<void>(api(`/clubs/${id}/membership`));
  }
}
