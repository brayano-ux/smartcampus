import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AbsenceResponse, PageResponse } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI } from '../../shared';
import { AbsencesService } from './absences.service';

/** SCOLARITE / ADMIN : suivi et justification des absences. */
@Component({
  selector: 'app-absences-page',
  imports: [...SHARED_UI, FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Absences" subtitle="Suivi de l'assiduité et justification des absences" icon="user-clock" />

    <div class="tabs" role="tablist">
      <button type="button" role="tab" [class.active]="justified() === false" (click)="setFilter(false)">
        <fa-icon icon="hourglass-half" /> À justifier
      </button>
      <button type="button" role="tab" [class.active]="justified() === true" (click)="setFilter(true)">
        <fa-icon icon="circle-check" /> Justifiées
      </button>
      <button type="button" role="tab" [class.active]="justified() === null" (click)="setFilter(null)">
        <fa-icon icon="list-check" /> Toutes
      </button>
    </div>

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!page()?.content?.length) {
        <app-empty-state icon="user-clock" title="Aucune absence" message="Aucune absence ne correspond à ce filtre." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Étudiant</th><th>Date</th><th>Séance</th><th>Statut</th><th>Justification</th><th class="actions">Actions</th></tr>
            </thead>
            <tbody>
              @for (a of page()!.content; track a.id) {
                <tr>
                  <td><span class="fw-600">{{ a.studentName }}</span><br /><span class="mono text-xs text-muted">{{ a.matricule || '—' }}</span></td>
                  <td class="nowrap">{{ a.absenceDate | date: 'EEE d MMM y' }}</td>
                  <td><span class="mono text-xs text-muted">{{ a.courseCode }}</span> {{ a.courseTitle }}<br /><span class="text-xs text-muted">{{ a.startTime | hm }}–{{ a.endTime | hm }}</span></td>
                  <td>
                    @if (a.justified) {
                      <span class="badge success">Justifiée</span>
                    } @else {
                      <span class="badge warning">Non justifiée</span>
                    }
                  </td>
                  <td class="text-sm">{{ a.justification || '—' }}</td>
                  <td class="actions">
                    @if (!a.justified) {
                      <button type="button" class="btn btn-success btn-sm" (click)="openJustify(a)"><fa-icon icon="check" /> Justifier</button>
                    }
                    <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" (click)="remove(a)" aria-label="Supprimer l'absence">
                      <fa-icon icon="trash" />
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="page()" (pageChange)="load($event)" />
      }
    </section>

    <app-modal [open]="!!selected()" title="Justifier l'absence" icon="file-signature" size="sm" (closed)="selected.set(null)">
      @if (selected(); as a) {
        <p class="text-sm">
          <strong>{{ a.studentName }}</strong> — {{ a.courseCode }} du {{ a.absenceDate | date: 'd MMMM y' }}
        </p>
        <div class="field">
          <label for="justif">Motif / justificatif <span class="req">*</span></label>
          <textarea id="justif" class="textarea" [(ngModel)]="justification" placeholder="Certificat médical du …" maxlength="255"></textarea>
        </div>
      }
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="selected.set(null)">Annuler</button>
        <button type="button" class="btn btn-primary" [disabled]="!justification.trim()" (click)="justify()"><fa-icon icon="check" /> Valider</button>
      </ng-container>
    </app-modal>
  `,
})
export class AbsencesPage implements OnInit {
  private readonly service = inject(AbsencesService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly page = signal<PageResponse<AbsenceResponse> | null>(null);
  protected readonly loading = signal(true);
  protected readonly justified = signal<boolean | null>(false);
  protected readonly selected = signal<AbsenceResponse | null>(null);
  protected justification = '';

  ngOnInit(): void {
    this.load();
  }

  protected setFilter(value: boolean | null): void {
    this.justified.set(value);
    this.load();
  }

  protected load(page = 0): void {
    this.loading.set(true);
    this.service.search({ justified: this.justified(), page, size: 20 }).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openJustify(a: AbsenceResponse): void {
    this.justification = '';
    this.selected.set(a);
  }

  protected justify(): void {
    const a = this.selected();
    if (!a) return;
    this.service.justify(a.id, this.justification.trim()).subscribe(() => {
      this.toast.success('Absence justifiée');
      this.selected.set(null);
      this.load(this.page()?.page ?? 0);
    });
  }

  protected async remove(a: AbsenceResponse): Promise<void> {
    const ok = await this.confirm.ask({
      title: "Supprimer l'absence",
      message: `Supprimer l'absence de ${a.studentName} du ${a.absenceDate} ? (erreur de saisie)`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.service.delete(a.id).subscribe(() => {
      this.toast.success('Absence supprimée');
      this.load(this.page()?.page ?? 0);
    });
  }
}
