import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { Claim, ClaimRequest, ClaimStatus, ClaimUpdateRequest } from '../../core/models';

/** Réclamations sur les notes (Should have S2). */
@Injectable({ providedIn: 'root' })
export class ClaimsService {
  private readonly http = inject(HttpClient);

  create(body: ClaimRequest): Observable<Claim> {
    return this.http.post<Claim>(api('/claims'), body);
  }

  list(status?: ClaimStatus | null): Observable<Claim[]> {
    return this.http.get<Claim[]>(api('/claims'), { params: toParams({ status }) });
  }

  update(id: number, body: ClaimUpdateRequest): Observable<Claim> {
    return this.http.patch<Claim>(api(`/claims/${id}`), body);
  }

  mine(): Observable<Claim[]> {
    return this.http.get<Claim[]>(api('/me/claims'));
  }
}
