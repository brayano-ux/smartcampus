import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api } from '../../core/http/api.utils';
import { DashboardResponse } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  /** Indicateurs dépendant du rôle, prochains créneaux et dernières annonces. */
  get(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(api('/me/dashboard'));
  }
}
