import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Claim, ClaimStatus } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { SHARED_UI, optionsOf } from '../../shared';
import { ClaimsService } from './claims.service';

/** ENSEIGNANT (ses matières), SCOLARITE, ADMIN : traitement des réclamations. */
@Component({
  selector: 'app-claims-page',
  imports: [...SHARED_UI, FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Réclamations" subtitle="Traitez les réclamations des étudiants sur les notes" icon="comments" />

    <div class="tabs" role="tablist">
      @for (s of filters; track s.label) {
        <button type="button" role="tab" [class.active]="status() === s.value" (click)="status.set(s.value); load()">{{ s.label }}</button>
      }
    </div>

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!claims().length) {
        <app-empty-state icon="check-double" title="Aucune réclamation" message="Aucune réclamation ne correspond à ce filtre." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Étudiant</th><th>Objet</th><th>Déposée le</th><th>Statut</th><th class="actions"></th></tr></thead>
            <tbody>
              @for (c of claims(); track c.id) {
                <tr>
                  <td><span class="fw-600">{{ c.studentName || '—' }}</span><br /><span class="mono text-xs text-muted">{{ c.matricule || '' }}</span></td>
                  <td>
                    <span class="fw-600">{{ c.subject }}</span>
                    @if (c.courseCode) {
                      <br /><span class="text-xs text-muted">{{ c.courseCode }} {{ c.evaluationTitle ? '— ' + c.evaluationTitle : '' }}</span>
                    }
                  </td>
                  <td class="nowrap">{{ c.createdAt | date: 'd MMM y' }}</td>
                  <td><app-status-badge kind="claimStatus" [value]="c.status" /></td>
                  <td class="actions"><button type="button" class="btn btn-secondary btn-sm" (click)="open(c)"><fa-icon icon="pen-to-square" /> Traiter</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <app-modal [open]="!!selected()" title="Traiter la réclamation" icon="comments" (closed)="selected.set(null)">
      @if (selected(); as c) {
        <dl class="kv mb-2">
          <dt>Étudiant</dt><dd>{{ c.studentName }}</dd>
          <dt>Objet</dt><dd>{{ c.subject }}</dd>
        </dl>
        <div class="alert mb-2"><fa-icon icon="comment-dots" /><div>{{ c.description }}</div></div>
        <div class="stack">
          <div class="field">
            <label for="st">Décision <span class="req">*</span></label>
            <select id="st" class="select" [(ngModel)]="newStatus">
              @for (s of statuses; track s.value) {
                <option [value]="s.value">{{ s.label }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="resp">Réponse à l'étudiant</label>
            <textarea id="resp" class="textarea" [(ngModel)]="response" placeholder="Après vérification de la copie…"></textarea>
          </div>
        </div>
      }
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="selected.set(null)">Annuler</button>
        <button type="button" class="btn btn-primary" (click)="save()"><fa-icon icon="paper-plane" /> Enregistrer</button>
      </ng-container>
    </app-modal>
  `,
})
export class ClaimsPage implements OnInit {
  private readonly service = inject(ClaimsService);
  private readonly toast = inject(ToastService);

  protected readonly statuses = optionsOf('claimStatus');
  protected readonly filters: { value: ClaimStatus | null; label: string }[] = [
    { value: 'OPEN', label: 'Ouvertes' },
    { value: 'IN_PROGRESS', label: 'En cours' },
    { value: 'ACCEPTED', label: 'Acceptées' },
    { value: 'REJECTED', label: 'Rejetées' },
    { value: null, label: 'Toutes' },
  ];
  protected readonly status = signal<ClaimStatus | null>('OPEN');
  protected readonly claims = signal<Claim[]>([]);
  protected readonly loading = signal(true);
  protected readonly selected = signal<Claim | null>(null);
  protected newStatus: ClaimStatus = 'IN_PROGRESS';
  protected response = '';

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.list(this.status()).subscribe({
      next: (c) => {
        this.claims.set(c);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected open(c: Claim): void {
    this.newStatus = c.status === 'OPEN' ? 'IN_PROGRESS' : c.status;
    this.response = c.response ?? '';
    this.selected.set(c);
  }

  protected save(): void {
    const c = this.selected();
    if (!c) return;
    this.service.update(c.id, { status: this.newStatus, response: this.response.trim() || null }).subscribe(() => {
      this.toast.success('Réclamation mise à jour', "L'étudiant a été notifié.");
      this.selected.set(null);
      this.load();
    });
  }
}
