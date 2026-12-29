import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Course, EvaluationRequest, EvaluationResponse, EvaluationType } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI, optionsOf, todayIso } from '../../shared';
import { GradesService } from './grades.service';

@Component({
  selector: 'app-evaluations-page',
  imports: [...SHARED_UI, ReactiveFormsModule, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/app/matieres" class="btn btn-ghost btn-sm mb-2"><fa-icon icon="arrow-left" /> Retour aux matières</a>

    <app-page-header
      [title]="course() ? course()!.code + ' — ' + course()!.title : 'Évaluations'"
      [subtitle]="course() ? course()!.levelName + ' · Semestre ' + course()!.semester + ' · ' + course()!.credits + ' crédits' : ''"
      icon="clipboard-list"
    >
      <button type="button" class="btn btn-primary" (click)="openCreate()"><fa-icon icon="plus" /> Nouvelle évaluation</button>
    </app-page-header>

    @if (totalWeight() > 0 && totalWeight() !== 100) {
      <div class="alert warning mb-2">
        <fa-icon icon="triangle-exclamation" />
        La somme des pondérations est de {{ totalWeight() }} %. La moyenne est calculée au prorata des poids (Σ note × poids / Σ poids).
      </div>
    }

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!evaluations().length) {
        <app-empty-state icon="clipboard-list" title="Aucune évaluation" message="Créez une première évaluation (contrôle continu, TP, examen…) pour saisir les notes.">
          <button type="button" class="btn btn-primary mt-1" (click)="openCreate()"><fa-icon icon="plus" /> Nouvelle évaluation</button>
        </app-empty-state>
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Intitulé</th>
                <th>Type</th>
                <th>Date</th>
                <th class="text-right">Pondération</th>
                <th>Statut</th>
                <th class="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (e of evaluations(); track e.id) {
                <tr>
                  <td class="fw-600">{{ e.title }}</td>
                  <td>{{ e.type | label: 'evaluationType' }}</td>
                  <td>{{ e.evalDate ? (e.evalDate | date: 'd MMM y') : '—' }}</td>
                  <td class="text-right">{{ e.weight }} %</td>
                  <td>
                    @if (e.published) {
                      <span class="badge success"><fa-icon icon="eye" /> Publiée</span>
                    } @else {
                      <span class="badge warning"><fa-icon icon="pen" /> Brouillon</span>
                    }
                  </td>
                  <td class="actions">
                    <a class="btn btn-primary btn-sm" [routerLink]="['/app/matieres', courseId(), 'evaluations', e.id]">
                      <fa-icon icon="table-cells" /> Notes
                    </a>
                    @if (!e.published) {
                      <button type="button" class="btn btn-success btn-sm" (click)="publish(e)" title="Publier aux étudiants">
                        <fa-icon icon="paper-plane" /> Publier
                      </button>
                    }
                    <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="openEdit(e)" aria-label="Modifier">
                      <fa-icon icon="pen-to-square" />
                    </button>
                    <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" (click)="remove(e)" aria-label="Supprimer">
                      <fa-icon icon="trash" />
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <app-modal [open]="modalOpen()" [title]="editing() ? 'Modifier l\\'évaluation' : 'Nouvelle évaluation'" icon="clipboard-list" (closed)="modalOpen.set(false)">
      <form id="eval-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-grid">
          <div class="field full">
            <label for="e-title">Intitulé <span class="req">*</span></label>
            <input id="e-title" class="input" formControlName="title" placeholder="Contrôle continu 1" />
            <app-field-error [control]="form.controls.title" />
          </div>
          <div class="field">
            <label for="e-type">Type <span class="req">*</span></label>
            <select id="e-type" class="select" formControlName="type">
              @for (t of types; track t.value) {
                <option [value]="t.value">{{ t.label }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="e-weight">Pondération (%) <span class="req">*</span></label>
            <input id="e-weight" type="number" class="input" formControlName="weight" min="1" max="100" />
            <app-field-error [control]="form.controls.weight" />
          </div>
          <div class="field">
            <label for="e-date">Date <span class="req">*</span></label>
            <input id="e-date" type="date" class="input" formControlName="evalDate" />
            <app-field-error [control]="form.controls.evalDate" />
          </div>
        </div>
      </form>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">Annuler</button>
        <button type="submit" form="eval-form" class="btn btn-primary" [disabled]="saving()"><fa-icon icon="floppy-disk" /> Enregistrer</button>
      </ng-container>
    </app-modal>
  `,
})
export class EvaluationsPage implements OnInit {
  /** Paramètre de route :courseId. */
  readonly courseId = input.required<string>();

  private readonly auth = inject(AuthService);
  private readonly academic = inject(AcademicService);
  private readonly service = inject(GradesService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly types = optionsOf('evaluationType');
  protected readonly course = signal<Course | null>(null);
  protected readonly evaluations = signal<EvaluationResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly modalOpen = signal(false);
  protected readonly editing = signal<EvaluationResponse | null>(null);
  protected readonly saving = signal(false);
  protected readonly totalWeight = computed(() => this.evaluations().reduce((s, e) => s + Number(e.weight), 0));

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    type: ['CC' as EvaluationType, Validators.required],
    weight: [30, [Validators.required, Validators.min(1), Validators.max(100)]],
    evalDate: [todayIso(), Validators.required],
  });

  ngOnInit(): void {
    const id = Number(this.courseId());
    const source = this.auth.hasRole('ADMIN', 'SCOLARITE') ? this.academic.courses() : this.academic.myCourses();
    source.subscribe((courses) => this.course.set(courses.find((c) => c.id === id) ?? null));
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.evaluations(Number(this.courseId())).subscribe({
      next: (e) => {
        this.evaluations.set(e);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.form.reset({ title: '', type: 'CC', weight: 30, evalDate: todayIso() });
    this.modalOpen.set(true);
  }

  protected openEdit(e: EvaluationResponse): void {
    this.editing.set(e);
    this.form.reset({ title: e.title, type: e.type, weight: e.weight, evalDate: e.evalDate });
    this.modalOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const body: EvaluationRequest = { courseId: Number(this.courseId()), ...this.form.getRawValue() };
    body.weight = Number(body.weight);
    const editing = this.editing();
    this.saving.set(true);
    (editing ? this.service.updateEvaluation(editing.id, body) : this.service.createEvaluation(body)).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Évaluation modifiée' : 'Évaluation créée');
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  protected async publish(e: EvaluationResponse): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Publier les notes',
      message: `Les notes de « ${e.title} » deviendront visibles par les étudiants, qui seront notifiés. Continuer ?`,
      confirmLabel: 'Publier',
    });
    if (!ok) return;
    this.service.publish(e.id).subscribe(() => {
      this.toast.success('Notes publiées', 'Les étudiants ont été notifiés.');
      this.load();
    });
  }

  protected async remove(e: EvaluationResponse): Promise<void> {
    const ok = await this.confirm.ask({
      title: "Supprimer l'évaluation",
      message: `Supprimer « ${e.title} » et toutes les notes associées ? Cette action est irréversible.`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.service.deleteEvaluation(e.id).subscribe(() => {
      this.toast.success('Évaluation supprimée');
      this.load();
    });
  }
}
