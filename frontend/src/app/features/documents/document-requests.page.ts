import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DocumentRequest, DocumentRequestStatus } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { SHARED_UI, optionsOf } from '../../shared';
import { DocumentsService } from './documents.service';

/** SCOLARITE / ADMIN : traitement des demandes de documents. */
@Component({
  selector: 'app-document-requests-page',
  imports: [...SHARED_UI, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Demandes de documents" subtitle="Préparez et délivrez les documents demandés par les étudiants" icon="file-signature" />

    <div class="tabs" role="tablist">
      @for (s of filters; track s.label) {
        <button type="button" role="tab" [class.active]="status() === s.value" (click)="status.set(s.value); load()">{{ s.label }}</button>
      }
    </div>

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!requests().length) {
        <app-empty-state icon="inbox" title="Aucune demande" message="Aucune demande ne correspond à ce filtre." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Étudiant</th><th>Document</th><th>Demandé le</th><th>Commentaire</th><th>Statut</th><th class="actions">Changer le statut</th></tr></thead>
            <tbody>
              @for (r of requests(); track r.id) {
                <tr>
                  <td><span class="fw-600">{{ r.studentName || '—' }}</span><br /><span class="mono text-xs text-muted">{{ r.matricule || '' }}</span></td>
                  <td>{{ r.type | label: 'documentType' }}</td>
                  <td class="nowrap">{{ r.requestedAt | date: 'd MMM y' }}</td>
                  <td class="text-sm text-muted">{{ r.comment || '—' }}</td>
                  <td><app-status-badge kind="documentStatus" [value]="r.status" /></td>
                  <td class="actions">
                    <label class="sr-only" [for]="'st-' + r.id">Statut</label>
                    <select [id]="'st-' + r.id" class="select input-sm" [value]="r.status" (change)="change(r, $any($event.target).value)">
                      @for (s of statuses; track s.value) {
                        <option [value]="s.value">{{ s.label }}</option>
                      }
                    </select>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class DocumentRequestsPage implements OnInit {
  private readonly service = inject(DocumentsService);
  private readonly toast = inject(ToastService);

  protected readonly statuses = optionsOf('documentStatus');
  protected readonly filters: { value: DocumentRequestStatus | null; label: string }[] = [
    { value: 'REQUESTED', label: 'Nouvelles' },
    { value: 'IN_PROGRESS', label: 'En traitement' },
    { value: 'READY', label: 'Prêtes' },
    { value: 'DELIVERED', label: 'Délivrées' },
    { value: null, label: 'Toutes' },
  ];
  protected readonly status = signal<DocumentRequestStatus | null>('REQUESTED');
  protected readonly requests = signal<DocumentRequest[]>([]);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.list(this.status()).subscribe({
      next: (r) => {
        this.requests.set(r);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected change(r: DocumentRequest, status: DocumentRequestStatus): void {
    if (status === r.status) return;
    this.service.updateStatus(r.id, status).subscribe({
      next: () => {
        this.toast.success('Statut mis à jour', "L'étudiant a été notifié.");
        this.load();
      },
      error: () => this.load(),
    });
  }
}
