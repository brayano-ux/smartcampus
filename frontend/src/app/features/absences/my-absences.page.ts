import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbsenceResponse } from '../../core/models';
import { SHARED_UI } from '../../shared';
import { AbsencesService } from './absences.service';

@Component({
  selector: 'app-my-absences-page',
  imports: [...SHARED_UI, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes absences" subtitle="Historique de vos absences et justifications" icon="user-clock" />

    <div class="grid cols-3 mb-2">
      <app-stat-card label="Absences" [value]="absences().length" icon="user-clock" />
      <app-stat-card label="Justifiées" [value]="justified()" icon="circle-check" tone="success" />
      <app-stat-card label="Non justifiées" [value]="absences().length - justified()" icon="triangle-exclamation" tone="warning" />
    </div>

    <div class="alert mb-2">
      <fa-icon icon="circle-info" />
      Pour justifier une absence, déposez votre justificatif (certificat médical, convocation…) auprès du service de la scolarité.
    </div>

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!absences().length) {
        <app-empty-state [icon]="['far', 'face-smile']" title="Aucune absence" message="Bravo, votre assiduité est parfaite !" />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Date</th><th>Horaire</th><th>Matière</th><th>Statut</th><th>Justification</th></tr>
            </thead>
            <tbody>
              @for (a of absences(); track a.id) {
                <tr>
                  <td class="nowrap">{{ a.absenceDate | date: 'EEE d MMM y' }}</td>
                  <td class="nowrap">{{ a.startTime | hm }} – {{ a.endTime | hm }}</td>
                  <td><span class="mono text-xs text-muted">{{ a.courseCode }}</span> {{ a.courseTitle }}</td>
                  <td>
                    @if (a.justified) {
                      <span class="badge success"><fa-icon icon="check" /> Justifiée</span>
                    } @else {
                      <span class="badge warning"><fa-icon icon="hourglass-half" /> Non justifiée</span>
                    }
                  </td>
                  <td class="text-sm text-muted">{{ a.justification || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class MyAbsencesPage implements OnInit {
  private readonly service = inject(AbsencesService);
  protected readonly absences = signal<AbsenceResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly justified = computed(() => this.absences().filter((a) => a.justified).length);

  ngOnInit(): void {
    this.service.mine().subscribe({
      next: (a) => {
        this.absences.set(a);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
