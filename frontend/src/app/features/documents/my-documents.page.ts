import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { DocumentRequest, DocumentType } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { SHARED_UI } from '../../shared';
import { DocumentsService } from './documents.service';

@Component({
  selector: 'app-my-documents-page',
  imports: [...SHARED_UI, FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes demandes de documents" subtitle="Attestations, relevés et certificats" icon="file-lines" />

    <section class="grid cols-3 mb-2">
      @for (t of types; track t.value) {
        <button type="button" class="card hoverable doc" (click)="open(t.value)">
          <span class="card-icon"><fa-icon [icon]="t.icon" /></span>
          <span class="fw-600">{{ t.value | label: 'documentType' }}</span>
          <span class="text-xs text-muted">{{ t.hint }}</span>
          <span class="go"><fa-icon icon="plus" /> Demander</span>
        </button>
      }
    </section>

    <section class="card flush">
      <div class="card-header"><h2><span class="card-icon"><fa-icon icon="clipboard-list" /></span> Historique</h2></div>
      @if (loading()) {
        <app-loading />
      } @else if (!requests().length) {
        <app-empty-state [icon]="['far', 'file-lines']" title="Aucune demande" message="Choisissez un document ci-dessus pour faire une demande." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Document</th><th>Demandé le</th><th>Commentaire</th><th>Statut</th></tr></thead>
            <tbody>
              @for (r of requests(); track r.id) {
                <tr>
                  <td class="fw-600">{{ r.type | label: 'documentType' }}</td>
                  <td class="nowrap">{{ r.requestedAt | date: 'd MMM y' }}</td>
                  <td class="text-sm text-muted">{{ r.comment || '—' }}</td>
                  <td><app-status-badge kind="documentStatus" [value]="r.status" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <app-modal [open]="!!type()" title="Demande de document" icon="file-signature" size="sm" (closed)="type.set(null)">
      <p>Document : <strong>{{ type() | label: 'documentType' }}</strong></p>
      <div class="field">
        <label for="comment">Commentaire (facultatif)</label>
        <textarea id="comment" class="textarea" [(ngModel)]="comment" maxlength="255" placeholder="Nombre d'exemplaires, usage (bourse, stage…)"></textarea>
      </div>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="type.set(null)">Annuler</button>
        <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="submit()"><fa-icon icon="paper-plane" /> Envoyer la demande</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .doc {
      display: flex; flex-direction: column; align-items: flex-start; gap: 0.4rem; text-align: left;
      font: inherit; color: inherit; cursor: pointer;
    }
    .go { margin-top: 0.4rem; color: var(--sc-primary-strong); font-weight: 600; font-size: var(--sc-fs-sm); }
  `,
})
export class MyDocumentsPage implements OnInit {
  private readonly service = inject(DocumentsService);
  private readonly toast = inject(ToastService);

  protected readonly types: { value: DocumentType; icon: IconProp; hint: string }[] = [
    { value: 'ATTESTATION_INSCRIPTION', icon: 'id-card', hint: "Justifie votre inscription pour l'année en cours." },
    { value: 'RELEVE_NOTES', icon: 'graduation-cap', hint: 'Relevé officiel de vos notes et crédits.' },
    { value: 'CERTIFICAT_SCOLARITE', icon: 'school', hint: 'Certifie que vous suivez les cours au campus.' },
  ];
  protected readonly requests = signal<DocumentRequest[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly type = signal<DocumentType | null>(null);
  protected comment = '';

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.service.mine().subscribe({
      next: (r) => {
        this.requests.set(r);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected open(type: DocumentType): void {
    this.comment = '';
    this.type.set(type);
  }

  protected submit(): void {
    const type = this.type();
    if (!type) return;
    this.saving.set(true);
    this.service.create({ type, comment: this.comment.trim() || null }).subscribe({
      next: () => {
        this.saving.set(false);
        this.type.set(null);
        this.toast.success('Demande envoyée', 'Vous serez notifié lorsque le document sera prêt.');
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }
}
