import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Course, Level, ScheduleSlotResponse, StudentResponse } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { LowerCasePipe } from '@angular/common';
import { SHARED_UI, todayIso } from '../../shared';
import { ScheduleService } from '../schedule/schedule.service';
import { StudentsService } from '../students/students.service';
import { AbsencesService } from './absences.service';

/** Appel numérique : séance + date, puis cocher les absents. */
@Component({
  selector: 'app-roll-call-page',
  imports: [...SHARED_UI, FormsModule, LowerCasePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Faire l'appel" subtitle="Sélectionnez la séance puis cochez les étudiants absents" icon="clipboard-user" />

    <section class="card mb-2">
      <div class="filters" style="margin-bottom: 0">
        @if (manager) {
          <div class="field">
            <label for="level">Niveau</label>
            <select id="level" class="select" [ngModel]="levelId()" (ngModelChange)="onLevel($event)">
              <option [ngValue]="null" disabled>Sélectionner…</option>
              @for (l of levels(); track l.id) {
                <option [ngValue]="l.id">{{ l.programName }} — {{ l.name }}</option>
              }
            </select>
          </div>
        }
        <div class="field grow">
          <label for="slot">Séance</label>
          <select id="slot" class="select" [ngModel]="slotId()" (ngModelChange)="onSlot($event)">
            <option [ngValue]="null" disabled>{{ slots().length ? 'Sélectionner une séance…' : 'Aucune séance disponible' }}</option>
            @for (s of slots(); track s.id) {
              <option [ngValue]="s.id">
                {{ s.dayOfWeek | dayOfWeek }} {{ s.startTime | hm }}–{{ s.endTime | hm }} · {{ s.courseCode }} {{ s.courseTitle }} ({{ s.sessionType }}, {{ s.roomCode }})
              </option>
            }
          </select>
        </div>
        <div class="field">
          <label for="date">Date de la séance</label>
          <input id="date" type="date" class="input" [max]="today" [ngModel]="date()" (ngModelChange)="date.set($event)" />
        </div>
      </div>
      @if (dateMismatch()) {
        <p class="text-sm mt-1" style="color: var(--sc-warning)">
          <fa-icon icon="triangle-exclamation" /> La date choisie n'est pas un {{ selectedSlot()!.dayOfWeek | dayOfWeek | lowercase }}.
        </p>
      }
    </section>

    @if (selectedSlot()) {
      <section class="card flush">
        <div class="card-header">
          <h2><span class="card-icon"><fa-icon icon="users" /></span> {{ selectedSlot()!.levelName }}</h2>
          <div class="row">
            <span class="badge success">{{ students().length - absent().size }} présent(s)</span>
            <span class="badge danger">{{ absent().size }} absent(s)</span>
          </div>
        </div>
        @if (loadingStudents()) {
          <app-loading label="Chargement de la liste…" />
        } @else if (!students().length) {
          <app-empty-state icon="user-graduate" title="Aucun étudiant" message="Aucun étudiant n'est inscrit dans ce niveau." />
        } @else {
          <div class="row px">
            <input class="input input-sm search" placeholder="Filtrer par nom ou matricule…" [ngModel]="query()" (ngModelChange)="query.set($event)" aria-label="Filtrer" />
            <button type="button" class="btn btn-ghost btn-sm" (click)="allPresent()"><fa-icon icon="check-double" /> Tous présents</button>
          </div>
          <ul class="roll">
            @for (s of filtered(); track s.id) {
              <li [class.is-absent]="absent().has(s.id)">
                <label class="checkbox">
                  <input type="checkbox" [checked]="absent().has(s.id)" (change)="toggle(s.id)" />
                  <span class="avatar">{{ s.firstName[0] }}{{ s.lastName[0] }}</span>
                  <span>
                    <span class="fw-600">{{ s.lastName }} {{ s.firstName }}</span><br />
                    <span class="mono text-xs text-muted">{{ s.matricule || 'Sans matricule' }}</span>
                  </span>
                </label>
                @if (absent().has(s.id)) {
                  <span class="badge danger">Absent</span>
                } @else {
                  <span class="badge success">Présent</span>
                }
              </li>
            }
          </ul>
          <div class="form-actions px-b">
            <button type="button" class="btn btn-primary" [disabled]="saving() || !date()" (click)="submit()">
              <fa-icon icon="paper-plane" /> Enregistrer l'appel ({{ absent().size }} absent(s))
            </button>
          </div>
        }
      </section>
    } @else {
      <div class="card"><app-empty-state icon="clipboard-user" title="Choisissez une séance" message="La liste des étudiants du niveau s'affichera ici." /></div>
    }
  `,
  styles: `
    .px { padding: 0 1.25rem 0.75rem; }
    .px-b { padding: 0 1.25rem 1.25rem; }
    .search { max-width: 320px; }
    .roll { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--sc-border); }
    .roll li {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 0.6rem 1.25rem; border-bottom: 1px solid var(--sc-border);
    }
    .roll li.is-absent { background: var(--sc-danger-tint); }
    .roll .checkbox { gap: 0.75rem; }
  `,
})
export class RollCallPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly schedule = inject(ScheduleService);
  private readonly academic = inject(AcademicService);
  private readonly studentsService = inject(StudentsService);
  private readonly service = inject(AbsencesService);
  private readonly toast = inject(ToastService);

  protected readonly manager = this.auth.hasRole('SCOLARITE', 'ADMIN') && !this.auth.hasRole('ENSEIGNANT');
  protected readonly today = todayIso();

  protected readonly levels = signal<Level[]>([]);
  protected readonly courses = signal<Course[]>([]);
  protected readonly slots = signal<ScheduleSlotResponse[]>([]);
  protected readonly students = signal<StudentResponse[]>([]);
  protected readonly levelId = signal<number | null>(null);
  protected readonly slotId = signal<number | null>(null);
  protected readonly date = signal(todayIso());
  protected readonly absent = signal(new Set<number>());
  protected readonly query = signal('');
  protected readonly loadingStudents = signal(false);
  protected readonly saving = signal(false);

  protected readonly selectedSlot = computed(() => this.slots().find((s) => s.id === this.slotId()) ?? null);
  protected readonly dateMismatch = computed(() => {
    const slot = this.selectedSlot();
    if (!slot || !this.date()) return false;
    const day = ((new Date(this.date() + 'T12:00:00').getDay() + 6) % 7) + 1;
    return day !== slot.dayOfWeek;
  });
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.students().filter(
      (s) => !q || `${s.lastName} ${s.firstName} ${s.matricule ?? ''}`.toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    if (this.manager) {
      this.academic.levels().subscribe((l) => this.levels.set(l));
    } else {
      forkJoin([this.schedule.mine(), this.academic.myCourses()]).subscribe(([slots, courses]) => {
        this.slots.set(this.sortSlots(slots));
        this.courses.set(courses);
      });
    }
  }

  protected onLevel(levelId: number): void {
    this.levelId.set(levelId);
    this.slotId.set(null);
    this.students.set([]);
    forkJoin([this.schedule.search({ levelId }), this.academic.courses({ levelId })]).subscribe(([slots, courses]) => {
      this.slots.set(this.sortSlots(slots));
      this.courses.set(courses);
    });
  }

  protected onSlot(slotId: number): void {
    this.slotId.set(slotId);
    this.absent.set(new Set());
    const slot = this.selectedSlot();
    if (!slot) return;
    this.date.set(this.lastDateFor(slot.dayOfWeek));
    const levelId = this.levelId() ?? this.courses().find((c) => c.id === slot.courseId)?.levelId;
    if (!levelId) {
      this.students.set([]);
      return;
    }
    this.loadingStudents.set(true);
    this.studentsService.search({ levelId, page: 0, size: 500 }).subscribe({
      next: (page) => {
        this.students.set([...page.content].sort((a, b) => a.lastName.localeCompare(b.lastName)));
        this.loadingStudents.set(false);
      },
      error: () => this.loadingStudents.set(false),
    });
  }

  protected allPresent(): void {
    this.absent.set(new Set());
  }

  protected toggle(id: number): void {
    this.absent.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected submit(): void {
    const slot = this.selectedSlot();
    if (!slot) return;
    if (!this.absent().size) {
      this.toast.success('Appel enregistré', 'Tous les étudiants sont présents.');
      return;
    }
    this.saving.set(true);
    this.service
      .record({ scheduleSlotId: slot.id, absenceDate: this.date(), studentIds: [...this.absent()] })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('Appel enregistré', `${this.absent().size} absence(s) enregistrée(s).`);
          this.absent.set(new Set());
        },
        error: () => this.saving.set(false),
      });
  }

  private sortSlots(slots: ScheduleSlotResponse[]): ScheduleSlotResponse[] {
    return [...slots].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
  }

  /** Date la plus récente (aujourd'hui inclus) tombant le jour de la séance. */
  private lastDateFor(dayOfWeek: number): string {
    const d = new Date();
    const current = ((d.getDay() + 6) % 7) + 1;
    d.setDate(d.getDate() - ((current - dayOfWeek + 7) % 7));
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
}
