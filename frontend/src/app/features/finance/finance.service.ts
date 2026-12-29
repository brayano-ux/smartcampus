import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { Fee, FeeRequest, FinanceResponse, Payment, PaymentRequest } from '../../core/models';

/** Frais de scolarité et paiements (Should have S1). */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private readonly http = inject(HttpClient);

  fees(filter: { academicYearId?: number | null; levelId?: number | null } = {}): Observable<Fee[]> {
    return this.http.get<Fee[]>(api('/fees'), { params: toParams(filter) });
  }

  saveFee(body: FeeRequest, id?: number): Observable<Fee> {
    return id ? this.http.put<Fee>(api(`/fees/${id}`), body) : this.http.post<Fee>(api('/fees'), body);
  }

  deleteFee(id: number): Observable<void> {
    return this.http.delete<void>(api(`/fees/${id}`));
  }

  payments(enrollmentId?: number | null): Observable<Payment[]> {
    return this.http.get<Payment[]>(api('/payments'), { params: toParams({ enrollmentId }) });
  }

  recordPayment(body: PaymentRequest): Observable<Payment> {
    return this.http.post<Payment>(api('/payments'), body);
  }

  myFinance(): Observable<FinanceResponse> {
    return this.http.get<FinanceResponse>(api('/me/finance'));
  }
}
