import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Book, Loan, PageResponse, StudentResponse, Teacher } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI } from '../../shared';
import { StudentsService } from '../students/students.service';
import { LibraryService } from './library.service';

type Tab = 'catalog' | 'mine' | 'loans';

interface Borrower {
  userId: number;
  label: string;
}

@Component({
  selector: 'app-library-page',
  imports: [...SHARED_UI, FormsModule, ReactiveFormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library.page.html',
  styles: `
    .book { display: flex; flex-direction: column; gap: 0.35rem; }
    .book h3 { margin: 0.4rem 0 0; font-size: 1rem; }
    .book p { margin: 0; }
    .cover {
      display: grid; place-items: center; height: 90px; border-radius: var(--sc-radius); font-size: 2rem;
      background: linear-gradient(135deg, var(--sc-primary-tint), #cfe8fb); color: var(--sc-primary-strong);
    }
    .grow { flex: 1; }
  `,
})
export class LibraryPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(LibraryService);
  private readonly students = inject(StudentsService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<void>();

  protected readonly manager = this.auth.hasRole('ADMIN', 'SCOLARITE');
  protected readonly tab = signal<Tab>('catalog');

  // Catalogue
  protected readonly search = signal('');
  protected readonly books = signal<PageResponse<Book> | null>(null);
  protected readonly loadingBooks = signal(true);
  protected readonly bookOpen = signal(false);
  protected readonly editingBook = signal<Book | null>(null);
  protected readonly bookForm = this.fb.group({
    isbn: ['', Validators.maxLength(20)],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    author: ['', [Validators.required, Validators.maxLength(150)]],
    publisher: ['', Validators.maxLength(120)],
    publicationYear: [null as number | null, [Validators.min(1450), Validators.max(2100)]],
    copiesTotal: [1, [Validators.required, Validators.min(0)]],
  });

  // Emprunts
  protected readonly myLoans = signal<Loan[]>([]);
  protected readonly activeLoans = signal<Loan[]>([]);
  protected readonly loadingLoans = signal(false);
  protected readonly loanBook = signal<Book | null>(null);
  protected readonly borrowerQuery = signal('');
  protected readonly borrowers = signal<Borrower[]>([]);
  protected borrowerId: number | null = null;
  protected dueAt = '';
  private teachers: Teacher[] = [];

  ngOnInit(): void {
    this.search$.pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadBooks());
    this.loadBooks();
  }

  protected switchTab(tab: Tab): void {
    this.tab.set(tab);
    if (tab === 'mine') this.loadMine();
    if (tab === 'loans') this.loadActive();
  }

  // ------------------------------------------------------------------ Catalogue
  protected onSearch(value: string): void {
    this.search.set(value);
    this.search$.next();
  }

  protected loadBooks(page = 0): void {
    this.loadingBooks.set(true);
    this.service.books(this.search().trim(), page).subscribe({
      next: (p) => {
        this.books.set(p);
        this.loadingBooks.set(false);
      },
      error: () => this.loadingBooks.set(false),
    });
  }

  protected openBook(b?: Book): void {
    this.editingBook.set(b ?? null);
    this.bookForm.reset({
      isbn: b?.isbn ?? '',
      title: b?.title ?? '',
      author: b?.author ?? '',
      publisher: b?.publisher ?? '',
      publicationYear: b?.publicationYear ?? null,
      copiesTotal: b?.copiesTotal ?? 1,
    });
    this.bookOpen.set(true);
  }

  protected saveBook(): void {
    if (this.bookForm.invalid) {
      this.bookForm.markAllAsTouched();
      return;
    }
    const v = this.bookForm.getRawValue();
    const editing = this.editingBook();
    this.service
      .saveBook(
        {
          isbn: v.isbn?.trim() || null,
          title: v.title!.trim(),
          author: v.author!.trim(),
          publisher: v.publisher?.trim() || null,
          publicationYear: v.publicationYear ? Number(v.publicationYear) : null,
          copiesTotal: Number(v.copiesTotal),
        },
        editing?.id,
      )
      .subscribe(() => {
        this.toast.success(editing ? 'Ouvrage modifié' : 'Ouvrage ajouté au catalogue');
        this.bookOpen.set(false);
        this.loadBooks(this.books()?.page ?? 0);
      });
  }

  protected async deleteBook(b: Book): Promise<void> {
    const ok = await this.confirm.ask({ title: "Supprimer l'ouvrage", message: `Retirer « ${b.title} » du catalogue ?`, confirmLabel: 'Supprimer', danger: true });
    if (!ok) return;
    this.service.deleteBook(b.id).subscribe(() => {
      this.toast.success('Ouvrage supprimé');
      this.loadBooks();
    });
  }

  // ------------------------------------------------------------------ Prêts
  protected openLoan(b: Book): void {
    this.loanBook.set(b);
    this.borrowerId = null;
    this.borrowerQuery.set('');
    this.borrowers.set([]);
    const due = new Date();
    due.setDate(due.getDate() + 14);
    this.dueAt = due.toISOString().slice(0, 10);
    if (!this.teachers.length) this.academic.teachers().subscribe((t) => (this.teachers = t));
  }

  protected searchBorrowers(): void {
    const q = this.borrowerQuery().trim().toLowerCase();
    if (!q) return;
    const teacherMatches: Borrower[] = this.teachers
      .filter((t) => `${t.lastName} ${t.firstName} ${t.staffNumber}`.toLowerCase().includes(q))
      .map((t) => ({ userId: t.userId, label: `${t.lastName} ${t.firstName} — Enseignant (${t.staffNumber})` }));
    this.students.search({ search: q, page: 0, size: 8 }).subscribe((p) => {
      const studentMatches: Borrower[] = p.content.map((s: StudentResponse) => ({
        userId: s.userId,
        label: `${s.lastName} ${s.firstName} — Étudiant (${s.matricule ?? 'sans matricule'})`,
      }));
      this.borrowers.set([...studentMatches, ...teacherMatches]);
    });
  }

  protected createLoan(): void {
    const book = this.loanBook();
    if (!book || !this.borrowerId) return;
    this.service
      .createLoan({ bookId: book.id, userId: this.borrowerId, dueAt: this.dueAt ? new Date(this.dueAt + 'T18:00:00').toISOString() : null })
      .subscribe(() => {
        this.toast.success('Emprunt enregistré', book.title);
        this.loanBook.set(null);
        this.loadBooks(this.books()?.page ?? 0);
      });
  }

  protected loadMine(): void {
    this.loadingLoans.set(true);
    this.service.myLoans().subscribe({
      next: (l) => {
        this.myLoans.set(l);
        this.loadingLoans.set(false);
      },
      error: () => this.loadingLoans.set(false),
    });
  }

  protected loadActive(): void {
    this.loadingLoans.set(true);
    this.service.loans(true).subscribe({
      next: (l) => {
        this.activeLoans.set(l);
        this.loadingLoans.set(false);
      },
      error: () => this.loadingLoans.set(false),
    });
  }

  protected async returnLoan(l: Loan): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Enregistrer le retour', message: `Retour de « ${l.bookTitle} » par ${l.userName} ?`, confirmLabel: 'Confirmer le retour' });
    if (!ok) return;
    this.service.returnLoan(l.id).subscribe(() => {
      this.toast.success('Retour enregistré');
      this.loadActive();
    });
  }
}
