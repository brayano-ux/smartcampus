import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { EvaluationRequest, EvaluationResponse, GradeEntry, GradeSheetRow, TranscriptResponse } from '../../core/models';

/** Évaluations, saisie des notes et relevés. */
@Injectable({ providedIn: 'root' })
export class GradesService {
  private readonly http = inject(HttpClient);

  evaluations(courseId: number): Observable<EvaluationResponse[]> {
    return this.http.get<EvaluationResponse[]>(api(`/courses/${courseId}/evaluations`));
  }

  createEvaluation(body: EvaluationRequest): Observable<EvaluationResponse> {
    return this.http.post<EvaluationResponse>(api('/evaluations'), body);
  }

  updateEvaluation(id: number, body: EvaluationRequest): Observable<EvaluationResponse> {
    return this.http.put<EvaluationResponse>(api(`/evaluations/${id}`), body);
  }

  deleteEvaluation(id: number): Observable<void> {
    return this.http.delete<void>(api(`/evaluations/${id}`));
  }

  publish(id: number): Observable<EvaluationResponse> {
    return this.http.patch<EvaluationResponse>(api(`/evaluations/${id}/publish`), null);
  }

  gradeSheet(evaluationId: number): Observable<GradeSheetRow[]> {
    return this.http.get<GradeSheetRow[]>(api(`/evaluations/${evaluationId}/grades`));
  }

  saveGrades(evaluationId: number, entries: GradeEntry[]): Observable<GradeSheetRow[]> {
    return this.http.put<GradeSheetRow[]>(api(`/evaluations/${evaluationId}/grades`), entries);
  }

  myTranscript(academicYearId?: number | null): Observable<TranscriptResponse> {
    return this.http.get<TranscriptResponse>(api('/me/transcript'), { params: toParams({ academicYearId }) });
  }

  studentTranscript(studentId: number, academicYearId?: number | null): Observable<TranscriptResponse> {
    return this.http.get<TranscriptResponse>(api(`/students/${studentId}/transcript`), {
      params: toParams({ academicYearId }),
    });
  }
}
