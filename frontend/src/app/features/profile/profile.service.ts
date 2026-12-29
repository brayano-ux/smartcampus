import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api } from '../../core/http/api.utils';
import { MeResponse, UpdateProfileRequest } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);

  get(): Observable<MeResponse> {
    return this.http.get<MeResponse>(api('/me'));
  }

  update(body: UpdateProfileRequest): Observable<MeResponse> {
    return this.http.put<MeResponse>(api('/me'), body);
  }
}
