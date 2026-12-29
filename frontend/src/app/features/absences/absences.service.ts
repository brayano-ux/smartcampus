import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { AbsenceQuery, AbsenceRequest, AbsenceResponse, PageResponse } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class AbsencesService {
  private readonly http = inject(HttpClient);

  /** Appel : enregistre les étudiants absents pour une séance et une date. */
  record(body: AbsenceRequest): Observable<AbsenceResponse[]> {
    return this.http.post<AbsenceResponse[]>(api('/absences'), body);
  }

  search(query: AbsenceQuery): Observable<PageResponse<AbsenceResponse>> {
    return this.http.get<PageResponse<AbsenceResponse>>(api('/absences'), { params: toParams(query) });
  }

  justify(id: number, justification: string): Observable<AbsenceResponse> {
    return this.http.patch<AbsenceResponse>(api(`/absences/${id}/justify`), { justification });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(api(`/absences/${id}`));
  }

  mine(): Observable<AbsenceResponse[]> {
    return this.http.get<AbsenceResponse[]>(api('/me/absences'));
  }
}
