import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { CampusEvent, CampusEventRequest } from '../../core/models';

/** Événements du campus (Should have S5). */
@Injectable({ providedIn: 'root' })
export class EventsService {
  private readonly http = inject(HttpClient);

  list(upcoming = true): Observable<CampusEvent[]> {
    return this.http.get<CampusEvent[]>(api('/events'), { params: toParams({ upcoming }) });
  }

  save(body: CampusEventRequest, id?: number): Observable<CampusEvent> {
    return id ? this.http.put<CampusEvent>(api(`/events/${id}`), body) : this.http.post<CampusEvent>(api('/events'), body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(api(`/events/${id}`));
  }

  /** 409 si l'événement est complet. */
  register(id: number): Observable<void> {
    return this.http.post<void>(api(`/events/${id}/registration`), null);
  }

  unregister(id: number): Observable<void> {
    return this.http.delete<void>(api(`/events/${id}/registration`));
  }
}
