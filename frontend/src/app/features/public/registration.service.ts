import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, silent } from '../../core/http/api.utils';
import { PublicProgram, RegisterRequest, RegisterResponse } from '../../core/models';

/** Endpoints publics (sans jeton) : catalogue des filières et pré-inscription. */
@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly http = inject(HttpClient);

  programs(): Observable<PublicProgram[]> {
    return this.http.get<PublicProgram[]>(api('/public/programs'));
  }

  /** Erreurs gérées par le formulaire (409 e-mail déjà utilisé, 400 validation). */
  register(body: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(api('/public/register'), body, silent());
  }
}
