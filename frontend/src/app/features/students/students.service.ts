import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { PageResponse, StudentResponse, StudentUpdateRequest } from '../../core/models';

export interface StudentQuery {
  levelId?: number | null;
  search?: string | null;
  page?: number;
  size?: number;
}

@Injectable({ providedIn: 'root' })
export class StudentsService {
  private readonly http = inject(HttpClient);

  search(query: StudentQuery): Observable<PageResponse<StudentResponse>> {
    return this.http.get<PageResponse<StudentResponse>>(api('/students'), {
      params: toParams({ sort: 'lastName,asc', ...query }),
    });
  }

  get(id: number): Observable<StudentResponse> {
    return this.http.get<StudentResponse>(api(`/students/${id}`));
  }

  update(id: number, body: StudentUpdateRequest): Observable<StudentResponse> {
    return this.http.put<StudentResponse>(api(`/students/${id}`), body);
  }
}
