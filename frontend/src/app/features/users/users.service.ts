import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { CreateUserRequest, PageResponse, Role, UpdateProfileRequest, UserResponse } from '../../core/models';

export interface UserQuery {
  role?: Role | null;
  search?: string | null;
  page?: number;
  size?: number;
}

/** Gestion des comptes (ADMIN). */
@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);

  search(query: UserQuery): Observable<PageResponse<UserResponse>> {
    return this.http.get<PageResponse<UserResponse>>(api('/users'), { params: toParams(query) });
  }

  get(id: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(api(`/users/${id}`));
  }

  /** Crée le compte Keycloak et envoie l'e-mail « définir le mot de passe ». */
  create(body: CreateUserRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(api('/users'), body);
  }

  update(id: number, body: UpdateProfileRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(api(`/users/${id}`), body);
  }

  setActive(id: number, active: boolean): Observable<UserResponse> {
    return this.http.patch<UserResponse>(api(`/users/${id}/status`), { active });
  }
}
