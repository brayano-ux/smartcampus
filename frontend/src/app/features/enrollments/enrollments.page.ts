import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicYear, EnrollmentResponse, EnrollmentStatus, Level, PageResponse, StudentResponse } from '../../core/models';
import { StudentsService } from '../students/students.service';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI } from '../../shared';
import { EnrollmentsService } from './enrollments.service';

/** SCOLARITE / ADMIN : validation des pré-inscriptions et réinscriptions. */
@Component({
  selector: 'app-enrollments-page',
  imports: [...SHARED_UI, FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Inscriptions" subtitle="Validez ou rejetez les dossiers d'inscription" icon="user-check">
      <button type="button" class="btn btn-primary" (click)="openReenroll()"><fa-icon icon="user-plus" /> Réinscription</button>
    </app-page-header>

    <div class="tabs" role="tablist">
      @for (s of statuses; track s.value) {
        <button type="button" role="tab" [class.active]="status() === s.value" (click)="status.set(s.value); load()">
          <fa-icon [icon]="s.icon" /> {{ s.label }}
        </button>
      }
    </div>

    <section class="card mb-2">
      <div class="filters" style="margin-bottom: 0">
        <div class="field">
          <label for="year">Année académique</label>
          <select id="year" class="select" [ngModel]="yearId()" (ngModelChange)="yearId.set($event); load()">
            <option [ngValue]="null">Toutes</option>
            @for (y of years(); track y.id) {
              <option [ngValue]="y.id">{{ y.label }}{{ y.current ? ' (courante)' : '' }}</option>
            }
          </select>
        </div>
        <div class="field grow">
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
        <app-empty-state icon="inbox" title="Aucun dossier" message="Aucune inscription ne correspond à ces critères." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Étudiant</th><th>Formation</th><th>Année</th><th>Déposée le</th><th>Statut</th><th class="actions">Actions</th></tr>
            </thead>
            <tbody>
              @for (e of page()!.content; track e.id) {
                <tr>
                  <td><span class="fw-600">{{ e.studentName }}</span><br /><span class="mono text-xs text-muted">{{ e.matricule || 'Matricule à attribuer' }}</span></td>
                  <td>{{ e.levelName }}<br /><span class="text-xs text-muted">{{ e.programName }}</span></td>
                  <td>{{ e.academicYearLabel }}</td>
                  <td class="nowrap">{{ e.enrolledAt | date: 'd MMM y' }}</td>
                  <td>
                    <app-status-badge kind="enrollmentStatus" [value]="e.status" />
                    @if (e.rejectionReason) {
                      <br /><span class="text-xs text-muted">{{ e.rejectionReason }}</span>
                    }
                  </td>
                  <td class="actions">
                    @if (e.status === 'PENDING') {
                      <button type="button" class="btn btn-success btn-sm" (click)="validate(e)"><fa-icon icon="check" /> Valider</button>
                      <button type="button" class="btn btn-danger btn-sm" (click)="openReject(e)"><fa-icon icon="ban" /> Rejeter</button>
                    } @else {
                      <span class="text-xs text-muted">{{ e.validatedAt ? 'Le ' + (e.validatedAt | date: 'd MMM y') : '—' }}</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="page()" (pageChange)="load($event)" />
      }
    </section>

    <app-modal [open]="!!rejecting()" title="Rejeter l'inscription" icon="ban" size="sm" (closed)="rejecting.set(null)">
      <p class="text-sm">Dossier de <strong>{{ rejecting()?.studentName }}</strong> — {{ rejecting()?.levelName }}.</p>
      <div class="field">
        <label for="reason">Motif du rejet <span class="req">*</span></label>
        <textarea id="reason" class="textarea" [(ngModel)]="reason" maxlength="255" placeholder="Pièces manquantes, dossier incomplet…"></textarea>
        <span class="hint">Le motif sera visible par l'étudiant.</span>
      </div>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="rejecting.set(null)">Annuler</button>
        <button type="button" class="btn btn-danger-solid" [disabled]="!reason.trim()" (click)="reject()"><fa-icon icon="ban" /> Rejeter</button>
      </ng-container>
    </app-modal>

    <app-modal [open]="reenrollOpen()" title="Réinscription d'un étudiant" icon="user-plus" (closed)="reenrollOpen.set(false)">
      <div class="form-grid">
        <div class="field full">
          <label for="sid">Étudiant <span class="req">*</span></label>
          <div class="row">
            <input id="sid" class="input" style="flex: 1" [(ngModel)]="studentQuery" placeholder="Nom ou matricule…" (keydown.enter)="searchStudents()" />
            <button type="button" class="btn btn-secondary" (click)="searchStudents()"><fa-icon icon="magnifying-glass" /> Chercher</button>
          </div>
          @if (studentResults().length) {
            <ul class="list picker">
              @for (s of studentResults(); track s.id) {
                <li>
                  <label class="checkbox">
                    <input type="radio" name="student" [value]="s.id" [(ngModel)]="reenroll.studentId" />
                    <span><span class="fw-600">{{ s.lastName }} {{ s.firstName }}</span> · <span class="mono text-xs">{{ s.matricule || '—' }}</span> · <span class="text-xs text-muted">{{ s.currentLevel || '' }}</span></span>
                  </label>
                </li>
              }
            </ul>
          }
        </div>
        <div class="field">
          <label for="r-year">Année académique <span class="req">*</span></label>
          <select id="r-year" class="select" [(ngModel)]="reenroll.academicYearId">
            <option [ngValue]="null" disabled>Sélectionner…</option>
            @for (y of years(); track y.id) {
              <option [ngValue]="y.id">{{ y.label }}</option>
            }
          </select>
        </div>
        <div class="field">
          <label for="r-level">Niveau <span class="req">*</span></label>
          <select id="r-level" class="select" [(ngModel)]="reenroll.levelId">
            <option [ngValue]="null" disabled>Sélectionner…</option>
            @for (l of levels(); track l.id) {
              <option [ngValue]="l.id">{{ l.programName }} — {{ l.name }}</option>
            }
          </select>
        </div>
      </div>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="reenrollOpen.set(false)">Annuler</button>
        <button type="button" class="btn btn-primary" [disabled]="!reenroll.studentId || !reenroll.academicYearId || !reenroll.levelId" (click)="createReenroll()">
          <fa-icon icon="floppy-disk" /> Créer l'inscription
        </button>
      </ng-container>
    </app-modal>
  `,
})
export class EnrollmentsPage implements OnInit {
  private readonly service = inject(EnrollmentsService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly students = inject(StudentsService);

  protected readonly statuses: { value: EnrollmentStatus | null; label: string; icon: 'hourglass-half' | 'circle-check' | 'ban' | 'list-check' }[] = [
    { value: 'PENDING', label: 'En attente', icon: 'hourglass-half' },
    { value: 'VALIDATED', label: 'Validées', icon: 'circle-check' },
    { value: 'REJECTED', label: 'Rejetées', icon: 'ban' },
    { value: null, label: 'Toutes', icon: 'list-check' },
  ];

  protected readonly page = signal<PageResponse<EnrollmentResponse> | null>(null);
  protected readonly years = signal<AcademicYear[]>([]);
  protected readonly levels = signal<Level[]>([]);
  protected readonly status = signal<EnrollmentStatus | null>('PENDING');
  protected readonly yearId = signal<number | null>(null);
  protected readonly levelId = signal<number | null>(null);
  protected readonly loading = signal(true);
  protected readonly rejecting = signal<EnrollmentResponse | null>(null);
  protected readonly reenrollOpen = signal(false);
  protected reason = '';
  protected studentQuery = '';
  protected readonly studentResults = signal<StudentResponse[]>([]);
  protected reenroll: { studentId: number | null; academicYearId: number | null; levelId: number | null } = {
    studentId: null,
    academicYearId: null,
    levelId: null,
  };

  ngOnInit(): void {
    this.academic.academicYears().subscribe((y) => this.years.set(y));
    this.academic.levels().subscribe((l) => this.levels.set(l));
    this.load();
  }

  protected load(page = 0): void {
    this.loading.set(true);
    this.service
      .search({ status: this.status(), academicYearId: this.yearId(), levelId: this.levelId(), page, size: 20 })
      .subscribe({
        next: (p) => {
          this.page.set(p);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected async validate(e: EnrollmentResponse): Promise<void> {
    const ok = await this.confirm.ask({
      title: "Valider l'inscription",
      message: `Valider l'inscription de ${e.studentName} en ${e.levelName} (${e.academicYearLabel}) ? Un matricule sera attribué s'il n'en a pas encore, et l'étudiant sera prévenu par e-mail.`,
      confirmLabel: 'Valider',
    });
    if (!ok) return;
    this.service.validate(e.id).subscribe((res) => {
      this.toast.success('Inscription validée', res.matricule ? `Matricule : ${res.matricule}` : undefined);
      this.load(this.page()?.page ?? 0);
    });
  }

  protected openReject(e: EnrollmentResponse): void {
    this.reason = '';
    this.rejecting.set(e);
  }

  protected reject(): void {
    const e = this.rejecting();
    if (!e) return;
    this.service.reject(e.id, this.reason.trim()).subscribe(() => {
      this.toast.success('Inscription rejetée');
      this.rejecting.set(null);
      this.load(this.page()?.page ?? 0);
    });
  }

  protected openReenroll(): void {
    const current = this.years().find((y) => y.current);
    this.reenroll = { studentId: null, academicYearId: current?.id ?? null, levelId: null };
    this.studentQuery = '';
    this.studentResults.set([]);
    this.reenrollOpen.set(true);
  }

  protected searchStudents(): void {
    const search = this.studentQuery.trim();
    if (!search) return;
    this.students.search({ search, page: 0, size: 8 }).subscribe((p) => this.studentResults.set(p.content));
  }

  protected createReenroll(): void {
    const { studentId, academicYearId, levelId } = this.reenroll;
    if (!studentId || !academicYearId || !levelId) return;
    this.service.create({ studentId: Number(studentId), academicYearId, levelId }).subscribe(() => {
      this.toast.success('Réinscription enregistrée', 'Le dossier est en attente de validation.');
      this.reenrollOpen.set(false);
      this.load();
    });
  }
}
