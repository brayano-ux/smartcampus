import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../../core/http/api.utils';
import { Book, BookRequest, Loan, LoanRequest, PageResponse } from '../../core/models';

/** Bibliothèque : catalogue et emprunts (Should have S7). */
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);

  books(search: string, page = 0, size = 12): Observable<PageResponse<Book>> {
    return this.http.get<PageResponse<Book>>(api('/books'), { params: toParams({ search, page, size }) });
  }

  saveBook(body: BookRequest, id?: number): Observable<Book> {
    return id ? this.http.put<Book>(api(`/books/${id}`), body) : this.http.post<Book>(api('/books'), body);
  }

  deleteBook(id: number): Observable<void> {
    return this.http.delete<void>(api(`/books/${id}`));
  }

  /** 409 s'il n'y a plus d'exemplaire disponible. */
  createLoan(body: LoanRequest): Observable<Loan> {
    return this.http.post<Loan>(api('/loans'), body);
  }

  returnLoan(id: number): Observable<Loan> {
    return this.http.patch<Loan>(api(`/loans/${id}/return`), null);
  }

  loans(active = true): Observable<Loan[]> {
    return this.http.get<Loan[]>(api('/loans'), { params: toParams({ active }) });
  }

  myLoans(): Observable<Loan[]> {
    return this.http.get<Loan[]>(api('/me/loans'));
  }
}
