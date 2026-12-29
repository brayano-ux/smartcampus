import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { Level, PageResponse, StudentResponse } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { SHARED_UI } from '../../shared';
import { StudentsService } from './students.service';

@Component({
  selector: 'app-students-page',
  imports: [...SHARED_UI, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Étudiants" subtitle="Annuaire des étudiants du campus" icon="user-graduate" />

    <section class="card mb-2">
      <div class="filters" style="margin-bottom: 0">
        <div class="field grow">
          <label for="q">Rechercher</label>
          <div class="input-icon">
            <fa-icon icon="magnifying-glass" />
            <input id="q" class="input" placeholder="Nom, prénom, matricule ou e-mail…" [ngModel]="search()" (ngModelChange)="onSearch($event)" />
          </div>
        </div>
        <div class="field">
          <label for="level">Niveau</label>
          <select id="level" class="select" [ngModel]="levelId()" (ngModelChange)="levelId.set($event); load()">
            <option [ngValue]="null">Tous les niveaux</option>
            @for (l of levels(); track l.id) {
              <option [ngValue]="l.id">{{ l.programName }} — {{ l.name }}</option>
            }
          </select>
        </div>
      </div>
    </section>

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!page()?.content?.length) {
        <app-empty-state icon="user-graduate" title="Aucun étudiant trouvé" message="Modifiez vos critères de recherche." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Étudiant</th><th>Matricule</th><th>Niveau</th><th>Contact</th><th class="actions"></th></tr>
            </thead>
            <tbody>
              @for (s of page()!.content; track s.id) {
                <tr>
                  <td>
                    <div class="row">
                      <span class="avatar">{{ s.firstName[0] }}{{ s.lastName[0] }}</span>
                      <span class="fw-600">{{ s.lastName }} {{ s.firstName }}</span>
                    </div>
                  </td>
                  <td class="mono">{{ s.matricule || '—' }}</td>
                  <td>{{ s.currentLevel || '—' }}</td>
                  <td class="text-sm">{{ s.email }}<br /><span class="text-muted">{{ s.phone || '' }}</span></td>
                  <td class="actions">
                    <a class="btn btn-secondary btn-sm" [routerLink]="['/app/etudiants', s.id]"><fa-icon icon="eye" /> Fiche</a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="page()" (pageChange)="load($event)" />
      }
    </section>
  `,
})
export class StudentsPage implements OnInit {
  private readonly service = inject(StudentsService);
  private readonly academic = inject(AcademicService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  protected readonly page = signal<PageResponse<StudentResponse> | null>(null);
  protected readonly levels = signal<Level[]>([]);
  protected readonly levelId = signal<number | null>(null);
  protected readonly search = signal('');
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.academic.levels().subscribe((l) => this.levels.set(l));
    this.search$.pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
    this.load();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.search$.next(value);
  }

  protected load(page = 0): void {
    this.loading.set(true);
    this.service.search({ levelId: this.levelId(), search: this.search().trim(), page, size: 20 }).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
