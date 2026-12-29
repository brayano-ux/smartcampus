import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { EnrollmentResponse } from '../../core/models';
import { SHARED_UI } from '../../shared';
import { EnrollmentsService } from './enrollments.service';

@Component({
  selector: 'app-my-enrollments-page',
  imports: [...SHARED_UI, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes inscriptions" subtitle="Historique de vos inscriptions administratives" icon="id-card" />

    @if (loading()) {
      <app-loading />
    } @else if (!enrollments().length) {
      <div class="card"><app-empty-state icon="id-card" title="Aucune inscription" message="Aucune inscription n'est enregistrée sur votre compte." /></div>
    } @else {
      <div class="timeline">
        @for (e of enrollments(); track e.id) {
          <article class="card item">
            <span class="dot" [class]="e.status"><fa-icon [icon]="e.status === 'VALIDATED' ? 'check' : e.status === 'REJECTED' ? 'xmark' : 'hourglass-half'" /></span>
            <div class="body">
              <div class="row-between">
                <h3>{{ e.academicYearLabel }} — {{ e.levelName }}</h3>
                <app-status-badge kind="enrollmentStatus" [value]="e.status" />
              </div>
              <p class="text-muted text-sm">{{ e.programName }}</p>
              <dl class="kv">
                <dt>Déposée le</dt><dd>{{ e.enrolledAt | date: 'd MMMM y à HH:mm' }}</dd>
                @if (e.validatedAt) {
                  <dt>Validée le</dt><dd>{{ e.validatedAt | date: 'd MMMM y' }}</dd>
                }
                @if (e.matricule) {
                  <dt>Matricule</dt><dd class="mono">{{ e.matricule }}</dd>
                }
              </dl>
              @if (e.status === 'PENDING') {
                <div class="alert mt-1"><fa-icon icon="circle-info" /> Votre dossier est en cours d'examen par la scolarité. Vous serez notifié dès sa validation.</div>
              }
              @if (e.status === 'REJECTED' && e.rejectionReason) {
                <div class="alert danger mt-1"><fa-icon icon="circle-xmark" /> Motif du rejet : {{ e.rejectionReason }}</div>
              }
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: `
    .timeline { display: flex; flex-direction: column; gap: 1rem; }
    .item { display: flex; gap: 1rem; }
    .body { flex: 1; h3 { margin: 0; } p { margin: 0.2rem 0 0.75rem; } }
    .dot {
      display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; flex-shrink: 0;
      background: var(--sc-warning-tint); color: var(--sc-warning);
      &.VALIDATED { background: var(--sc-success-tint); color: var(--sc-success); }
      &.REJECTED { background: var(--sc-danger-tint); color: var(--sc-danger); }
    }
  `,
})
export class MyEnrollmentsPage implements OnInit {
  private readonly service = inject(EnrollmentsService);
  protected readonly enrollments = signal<EnrollmentResponse[]>([]);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.service.mine().subscribe({
      next: (e) => {
        this.enrollments.set(e);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
