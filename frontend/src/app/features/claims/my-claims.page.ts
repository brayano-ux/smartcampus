import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Claim } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { SHARED_UI } from '../../shared';
import { ClaimsService } from './claims.service';

@Component({
  selector: 'app-my-claims-page',
  imports: [...SHARED_UI, ReactiveFormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes réclamations" subtitle="Contestez une note ou signalez une erreur" icon="comment-dots">
      <button type="button" class="btn btn-primary" (click)="open()"><fa-icon icon="plus" /> Nouvelle réclamation</button>
    </app-page-header>

    @if (loading()) {
      <app-loading />
    } @else if (!claims().length) {
      <div class="card">
        <app-empty-state [icon]="['far', 'comment-dots']" title="Aucune réclamation" message="Vous n'avez déposé aucune réclamation.">
          <button type="button" class="btn btn-primary mt-1" (click)="open()"><fa-icon icon="plus" /> Nouvelle réclamation</button>
        </app-empty-state>
      </div>
    } @else {
      <div class="stack">
        @for (c of claims(); track c.id) {
          <article class="card">
            <div class="row-between">
              <h3>{{ c.subject }}</h3>
              <app-status-badge kind="claimStatus" [value]="c.status" />
            </div>
            <p class="text-xs text-muted">
              Déposée le {{ c.createdAt | date: 'd MMMM y à HH:mm' }}
              @if (c.courseCode) {
                · {{ c.courseCode }} {{ c.evaluationTitle ? '— ' + c.evaluationTitle : '' }}
              }
            </p>
            <p class="text-sm">{{ c.description }}</p>
            @if (c.response) {
              <div class="alert" [class.success]="c.status === 'ACCEPTED'" [class.danger]="c.status === 'REJECTED'">
                <fa-icon icon="comments" />
                <div><strong>Réponse :</strong> {{ c.response }}</div>
              </div>
            }
          </article>
        }
      </div>
    }

    <app-modal [open]="modalOpen()" title="Nouvelle réclamation" icon="comment-dots" (closed)="modalOpen.set(false)">
      <form id="claim-form" [formGroup]="form" (ngSubmit)="submit()" class="stack" novalidate>
        <div class="field">
          <label for="c-subject">Objet <span class="req">*</span></label>
          <input id="c-subject" class="input" formControlName="subject" placeholder="Ex. : Note de CC1 d'Algorithmique" />
          <app-field-error [control]="form.controls.subject" />
        </div>
        <div class="field">
          <label for="c-desc">Description <span class="req">*</span></label>
          <textarea id="c-desc" class="textarea" formControlName="description" rows="5" placeholder="Expliquez précisément votre demande…"></textarea>
          <app-field-error [control]="form.controls.description" />
        </div>
        <p class="text-xs text-muted"><fa-icon icon="circle-info" /> Votre réclamation sera transmise à l'enseignant concerné et à la scolarité.</p>
      </form>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">Annuler</button>
        <button type="submit" form="claim-form" class="btn btn-primary" [disabled]="saving()"><fa-icon icon="paper-plane" /> Envoyer</button>
      </ng-container>
    </app-modal>
  `,
  styles: `h3 { margin: 0; } p { margin: 0.4rem 0; }`,
})
export class MyClaimsPage implements OnInit {
  private readonly service = inject(ClaimsService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly claims = signal<Claim[]>([]);
  protected readonly loading = signal(true);
  protected readonly modalOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    subject: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.service.mine().subscribe({
      next: (c) => {
        this.claims.set(c);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected open(): void {
    this.form.reset();
    this.modalOpen.set(true);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.service.create({ subject: v.subject.trim(), description: v.description.trim(), gradeId: null }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success('Réclamation envoyée');
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }
}
