import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { EvaluationResponse, GradeEntry, GradeSheetRow } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { SHARED_UI } from '../../shared';
import { GradesService } from './grades.service';

type RowForm = FormGroup<{
  studentId: FormControl<number>;
  value: FormControl<number | null>;
  comment: FormControl<string>;
}>;

/** Grille de saisie groupée des notes d'une évaluation (0 à 20). */
@Component({
  selector: 'app-grade-sheet-page',
  imports: [...SHARED_UI, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="['/app/matieres', courseId()]" class="btn btn-ghost btn-sm mb-2"><fa-icon icon="arrow-left" /> Retour aux évaluations</a>

    <app-page-header
      [title]="evaluation()?.title ?? 'Saisie des notes'"
      [subtitle]="evaluation() ? (evaluation()!.type | label: 'evaluationType') + ' · pondération ' + evaluation()!.weight + ' %' : 'Grille de notes'"
      icon="table-cells"
    >
      <button type="button" class="btn btn-secondary" (click)="load()" [disabled]="loading()"><fa-icon icon="rotate-left" /> Annuler les modifications</button>
      <button type="button" class="btn btn-primary" (click)="save()" [disabled]="saving() || loading() || !rows.length">
        <fa-icon [icon]="saving() ? 'spinner' : 'floppy-disk'" [animation]="saving() ? 'spin' : undefined" /> Enregistrer les notes
      </button>
    </app-page-header>

    @if (evaluation()?.published) {
      <div class="alert mb-2"><fa-icon icon="eye" /> Ces notes sont publiées : toute modification est immédiatement visible par les étudiants.</div>
    }

    <div class="grid cols-4 mb-2">
      <app-stat-card label="Étudiants" [value]="rows.length" icon="users" />
      <app-stat-card label="Notes saisies" [value]="stats().count + ' / ' + rows.length" icon="check-double" tone="navy" />
      <app-stat-card label="Moyenne" [value]="(stats().avg | grade)" icon="chart-line" tone="success" />
      <app-stat-card label="Min / Max" [value]="(stats().min | grade) + ' / ' + (stats().max | grade)" icon="chart-pie" tone="warning" />
    </div>

    <section class="card flush">
      @if (loading()) {
        <app-loading label="Chargement de la grille…" />
      } @else if (!rows.length) {
        <app-empty-state icon="user-graduate" title="Aucun étudiant" message="Aucun étudiant inscrit (inscription validée) dans le niveau de cette matière." />
      } @else {
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Matricule</th>
                  <th>Étudiant</th>
                  <th style="width: 140px">Note / 20</th>
                  <th>Commentaire</th>
                </tr>
              </thead>
              <tbody formArrayName="rows">
                @for (row of rows.controls; track row.controls.studentId.value; let i = $index) {
                  <tr [formGroupName]="i">
                    <td class="text-muted">{{ i + 1 }}</td>
                    <td class="mono">{{ sheet()[i]?.matricule || '—' }}</td>
                    <td class="fw-600">{{ sheet()[i]?.studentName }}</td>
                    <td>
                      <input
                        type="number"
                        class="input input-sm grade-input"
                        formControlName="value"
                        min="0"
                        max="20"
                        step="0.25"
                        [attr.aria-label]="'Note de ' + sheet()[i]?.studentName"
                        [class.low]="(row.controls.value.value ?? 20) < 10"
                      />
                      @if (row.controls.value.invalid) {
                        <span class="error text-xs text-danger">Entre 0 et 20</span>
                      }
                    </td>
                    <td>
                      <input class="input input-sm" formControlName="comment" placeholder="Optionnel" [attr.aria-label]="'Commentaire pour ' + sheet()[i]?.studentName" />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </form>
      }
    </section>
  `,
  styles: `
    .grade-input { width: 100px; font-weight: 600; text-align: right; }
    .grade-input.low { color: var(--sc-danger); }
  `,
})
export class GradeSheetPage implements OnInit {
  readonly courseId = input.required<string>();
  readonly evaluationId = input.required<string>();

  private readonly service = inject(GradesService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly evaluation = signal<EvaluationResponse | null>(null);
  protected readonly sheet = signal<GradeSheetRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  protected readonly rows = this.fb.array<RowForm>([]);
  protected readonly form = this.fb.group({ rows: this.rows as FormArray<RowForm> });

  private readonly values = toSignal(this.form.valueChanges.pipe(startWith(null)));

  protected readonly stats = computed(() => {
    this.values();
    const nums = this.rows.controls
      .map((r) => r.controls.value.value)
      .filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(Number(v)))
      .map(Number);
    if (!nums.length) return { count: 0, avg: null, min: null, max: null };
    return {
      count: nums.length,
      avg: nums.reduce((a, b) => a + b, 0) / nums.length,
      min: Math.min(...nums),
      max: Math.max(...nums),
    };
  });

  ngOnInit(): void {
    this.service.evaluations(Number(this.courseId())).subscribe((list) =>
      this.evaluation.set(list.find((e) => e.id === Number(this.evaluationId())) ?? null),
    );
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.gradeSheet(Number(this.evaluationId())).subscribe({
      next: (rows) => {
        this.sheet.set(rows);
        this.rows.clear();
        for (const r of rows) {
          this.rows.push(
            this.fb.group({
              studentId: this.fb.nonNullable.control(r.studentId),
              value: this.fb.control<number | null>(r.value, [Validators.min(0), Validators.max(20)]),
              comment: this.fb.nonNullable.control(r.comment ?? ''),
            }),
          );
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Notes invalides', 'Chaque note doit être comprise entre 0 et 20.');
      return;
    }
    const entries: GradeEntry[] = this.rows.controls
      .map((r) => r.getRawValue())
      .filter((r) => r.value !== null && (r.value as unknown) !== '')
      .map((r) => ({ studentId: r.studentId, value: Number(r.value), comment: r.comment.trim() || null }));

    this.saving.set(true);
    this.service.saveGrades(Number(this.evaluationId()), entries).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Notes enregistrées', `${entries.length} note(s) enregistrée(s).`);
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }
}
