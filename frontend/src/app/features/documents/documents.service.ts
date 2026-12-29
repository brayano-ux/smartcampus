import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { DocumentRequest, DocumentRequestCreate, DocumentRequestStatus } from '../../core/models';

/** Demandes de documents administratifs (Should have S3). */
@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private readonly http = inject(HttpClient);

  create(body: DocumentRequestCreate): Observable<DocumentRequest> {
    return this.http.post<DocumentRequest>(api('/document-requests'), body);
  }

  list(status?: DocumentRequestStatus | null): Observable<DocumentRequest[]> {
    return this.http.get<DocumentRequest[]>(api('/document-requests'), { params: toParams({ status }) });
  }

  updateStatus(id: number, status: DocumentRequestStatus): Observable<DocumentRequest> {
    return this.http.patch<DocumentRequest>(api(`/document-requests/${id}/status`), { status });
  }

  mine(): Observable<DocumentRequest[]> {
    return this.http.get<DocumentRequest[]>(api('/me/document-requests'));
  }
}
