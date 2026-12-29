import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { EnrollmentRequest, EnrollmentResponse, EnrollmentStatus, PageResponse } from '../../core/models';

export interface EnrollmentQuery {
  status?: EnrollmentStatus | null;
  academicYearId?: number | null;
  levelId?: number | null;
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class EnrollmentsService {
  private readonly http = inject(HttpClient);

  search(query: EnrollmentQuery): Observable<PageResponse<EnrollmentResponse>> {
    return this.http.get<PageResponse<EnrollmentResponse>>(api('/enrollments'), { params: toParams(query) });
  }

  /** Réinscription annuelle d'un étudiant existant. */
  create(body: EnrollmentRequest): Observable<EnrollmentResponse> {
    return this.http.post<EnrollmentResponse>(api('/enrollments'), body);
  }

  validate(id: number): Observable<EnrollmentResponse> {
    return this.http.patch<EnrollmentResponse>(api(`/enrollments/${id}/validate`), null);
  }

  reject(id: number, reason: string): Observable<EnrollmentResponse> {
    return this.http.patch<EnrollmentResponse>(api(`/enrollments/${id}/reject`), { reason });
  }

  mine(): Observable<EnrollmentResponse[]> {
    return this.http.get<EnrollmentResponse[]>(api('/me/enrollments'));
  }
}
