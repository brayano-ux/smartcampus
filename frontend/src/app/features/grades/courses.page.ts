import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Course, Level } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { SHARED_UI } from '../../shared';

/** ENSEIGNANT : ses matières. SCOLARITE / ADMIN : toutes les matières, filtrées par niveau. */
@Component({
  selector: 'app-courses-page',
  imports: [...SHARED_UI, RouterLink, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      [title]="teacher ? 'Mes matières' : 'Évaluations & notes'"
      [subtitle]="teacher ? 'Gérez les évaluations et saisissez les notes de vos matières' : 'Choisissez une matière pour gérer ses évaluations'"
      icon="chalkboard-user"
    />

    @if (!teacher) {
      <div class="card mb-2">
        <div class="filters" style="margin-bottom: 0">
          <div class="field grow">
            <label for="level">Niveau</label>
            <select id="level" class="select" [ngModel]="levelId()" (ngModelChange)="levelId.set($event); load()">
              <option [ngValue]="null">Tous les niveaux</option>
              @for (l of levels(); track l.id) {
                <option [ngValue]="l.id">{{ l.programName }} — {{ l.name }}</option>
              }
            </select>
          </div>
          <div class="field grow">
            <label for="q">Rechercher</label>
            <div class="input-icon">
              <fa-icon icon="magnifying-glass" />
              <input id="q" class="input" placeholder="Code ou intitulé…" [ngModel]="query()" (ngModelChange)="query.set($event)" />
            </div>
          </div>
        </div>
      </div>
    }

    @if (loading()) {
      <app-loading />
    } @else if (!filtered().length) {
      <div class="card">
        <app-empty-state
          icon="book"
          title="Aucune matière"
          [message]="teacher ? 'Aucune matière ne vous est encore attribuée.' : 'Aucune matière ne correspond.'"
        />
      </div>
    } @else {
      <div class="grid auto">
        @for (c of filtered(); track c.id) {
          <a class="card hoverable course" [routerLink]="['/app/matieres', c.id]">
            <div class="row-between">
              <span class="badge">{{ c.code }}</span>
              <span class="badge neutral">Semestre {{ c.semester }}</span>
            </div>
            <h3>{{ c.title }}</h3>
            <p class="text-sm text-muted"><fa-icon icon="layer-group" /> {{ c.levelName }}</p>
            <div class="meta text-sm">
              <span><fa-icon icon="award" /> {{ c.credits }} crédits</span>
              <span><fa-icon icon="star" /> Coef. {{ c.coefficient }}</span>
              <span><fa-icon icon="clock" /> {{ c.hours }} h</span>
            </div>
            @if (!teacher) {
              <p class="text-xs text-muted"><fa-icon icon="chalkboard-user" /> {{ c.teacherName || 'Enseignant non attribué' }}</p>
            }
            <span class="go">Évaluations <fa-icon icon="arrow-right" /></span>
          </a>
        }
      </div>
    }
  `,
  styles: `
    .course { display: flex; flex-direction: column; gap: 0.5rem; color: inherit; text-decoration: none !important; }
    h3 { margin: 0.25rem 0 0; }
    p { margin: 0; }
    .meta { display: flex; gap: 1rem; flex-wrap: wrap; color: var(--sc-ink-soft); fa-icon { color: var(--sc-primary-strong); } }
    .go { margin-top: auto; padding-top: 0.5rem; font-weight: 600; font-size: var(--sc-fs-sm); color: var(--sc-primary-strong); }
  `,
})
export class CoursesPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly academic = inject(AcademicService);

  protected readonly teacher = this.auth.hasRole('ENSEIGNANT') && !this.auth.hasRole('ADMIN', 'SCOLARITE');
  protected readonly courses = signal<Course[]>([]);
  protected readonly levels = signal<Level[]>([]);
  protected readonly levelId = signal<number | null>(null);
  protected readonly query = signal('');
  protected readonly loading = signal(true);

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.courses().filter((c) => !q || `${c.code} ${c.title}`.toLowerCase().includes(q));
  });

  ngOnInit(): void {
    if (!this.teacher) this.academic.levels().subscribe((l) => this.levels.set(l));
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    const request = this.teacher ? this.academic.myCourses() : this.academic.courses({ levelId: this.levelId() });
    request.subscribe({
      next: (c) => {
        this.courses.set(c);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
