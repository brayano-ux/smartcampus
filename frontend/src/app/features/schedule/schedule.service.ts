import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, silent, toParams } from '../../core/http/api.utils';
import { ScheduleQuery, ScheduleSlotRequest, ScheduleSlotResponse } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class ScheduleService {
  private readonly http = inject(HttpClient);

  /** Emploi du temps de l'utilisateur (étudiant : son niveau ; enseignant : ses cours). */
  mine(): Observable<ScheduleSlotResponse[]> {
    return this.http.get<ScheduleSlotResponse[]>(api('/me/schedule'));
  }

  search(query: ScheduleQuery): Observable<ScheduleSlotResponse[]> {
    return this.http.get<ScheduleSlotResponse[]>(api('/schedule'), { params: toParams(query) });
  }

  /** 409 (conflit salle / enseignant) géré par le formulaire. */
  create(body: ScheduleSlotRequest): Observable<ScheduleSlotResponse> {
    return this.http.post<ScheduleSlotResponse>(api('/schedule'), body, silent());
  }

  update(id: number, body: ScheduleSlotRequest): Observable<ScheduleSlotResponse> {
    return this.http.put<ScheduleSlotResponse>(api(`/schedule/${id}`), body, silent());
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(api(`/schedule/${id}`));
  }
}
