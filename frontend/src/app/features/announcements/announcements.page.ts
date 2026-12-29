import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { AnnouncementResponse, Audience, PageResponse } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI, isoToLocalInput, localInputToIso, optionsOf } from '../../shared';
import { AnnouncementsService } from './announcements.service';

@Component({
  selector: 'app-announcements-page',
  imports: [...SHARED_UI, ReactiveFormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Annonces" subtitle="Les informations officielles du campus" icon="bullhorn">
      @if (canPublish) {
        <button type="button" class="btn btn-primary" (click)="open()"><fa-icon icon="plus" /> Nouvelle annonce</button>
      }
    </app-page-header>

    @if (loading()) {
      <app-loading />
    } @else if (!page()?.content?.length) {
      <div class="card"><app-empty-state icon="bullhorn" title="Aucune annonce" message="Aucune annonce n'est publiée pour le moment." /></div>
    } @else {
      <div class="stack">
        @for (a of page()!.content; track a.id) {
          <article class="card announcement" [class.pinned]="a.pinned">
            <header class="row-between">
              <div class="row">
                @if (a.pinned) {
                  <span class="badge"><fa-icon icon="thumbtack" /> Épinglée</span>
                }
                <app-status-badge kind="audience" [value]="a.audience" />
              </div>
              @if (canEdit(a)) {
                <div class="row">
                  <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="open(a)" aria-label="Modifier"><fa-icon icon="pen-to-square" /></button>
                  <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" (click)="remove(a)" aria-label="Supprimer"><fa-icon icon="trash" /></button>
                </div>
              }
            </header>
            <h2>{{ a.title }}</h2>
            <p class="content">{{ a.content }}</p>
            <footer class="text-xs text-muted">
              <fa-icon icon="user" /> {{ a.authorName }} · <fa-icon icon="clock" /> {{ a.publishedAt | date: 'd MMMM y à HH:mm' }}
              @if (a.expiresAt) {
                · Expire le {{ a.expiresAt | date: 'd MMM y' }}
              }
            </footer>
          </article>
        }
      </div>
      <div class="card flush mt-2"><app-pagination [page]="page()" (pageChange)="load($event)" /></div>
    }

    <app-modal [open]="modalOpen()" [title]="editing() ? 'Modifier l\\'annonce' : 'Nouvelle annonce'" icon="bullhorn" size="lg" (closed)="modalOpen.set(false)">
      <form id="ann-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-grid">
          <div class="field full">
            <label for="a-title">Titre <span class="req">*</span></label>
            <input id="a-title" class="input" formControlName="title" />
            <app-field-error [control]="form.controls.title" />
          </div>
          <div class="field full">
            <label for="a-content">Contenu <span class="req">*</span></label>
            <textarea id="a-content" class="textarea" rows="6" formControlName="content"></textarea>
            <app-field-error [control]="form.controls.content" />
          </div>
          <div class="field">
            <label for="a-aud">Destinataires <span class="req">*</span></label>
            <select id="a-aud" class="select" formControlName="audience">
              @for (o of audiences; track o.value) {
                <option [value]="o.value">{{ o.label }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="a-exp">Date d'expiration</label>
            <input id="a-exp" type="datetime-local" class="input" formControlName="expiresAt" />
            <span class="hint">Laisser vide pour une annonce permanente.</span>
          </div>
          <label class="checkbox full"><input type="checkbox" formControlName="pinned" /> <fa-icon icon="thumbtack" /> Épingler en haut de la liste</label>
        </div>
      </form>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">Annuler</button>
        <button type="submit" form="ann-form" class="btn btn-primary" [disabled]="saving()"><fa-icon icon="paper-plane" /> Publier</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .announcement h2 { margin: 0.75rem 0 0.5rem; font-size: 1.15rem; }
    .announcement.pinned { border-left: 4px solid var(--sc-primary); }
    .content { white-space: pre-line; color: var(--sc-ink-soft); }
    footer fa-icon { color: var(--sc-primary-strong); }
  `,
})
export class AnnouncementsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(AnnouncementsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly canPublish = this.auth.hasRole('ADMIN', 'SCOLARITE', 'ENSEIGNANT');
  protected readonly audiences = optionsOf('audience');
  protected readonly page = signal<PageResponse<AnnouncementResponse> | null>(null);
  protected readonly loading = signal(true);
  protected readonly modalOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly editing = signal<AnnouncementResponse | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    content: ['', [Validators.required, Validators.maxLength(5000)]],
    audience: ['ALL' as Audience, Validators.required],
    pinned: [false],
    expiresAt: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(page = 0): void {
    this.loading.set(true);
    this.service.list(page).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** L'API autorise la modification à l'auteur ou à l'ADMIN. */
  protected canEdit(a: AnnouncementResponse): boolean {
    if (this.auth.hasRole('ADMIN')) return true;
    return this.canPublish && a.authorName === this.auth.displayName();
  }

  protected open(a?: AnnouncementResponse): void {
    this.editing.set(a ?? null);
    this.form.reset({
      title: a?.title ?? '',
      content: a?.content ?? '',
      audience: a?.audience ?? 'ALL',
      pinned: a?.pinned ?? false,
      expiresAt: isoToLocalInput(a?.expiresAt),
    });
    this.modalOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const editing = this.editing();
    this.saving.set(true);
    this.service
      .save(
        { title: v.title.trim(), content: v.content.trim(), audience: v.audience, pinned: v.pinned, expiresAt: localInputToIso(v.expiresAt) },
        editing?.id,
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modalOpen.set(false);
          this.toast.success(editing ? 'Annonce modifiée' : 'Annonce publiée');
          this.load();
        },
        error: () => this.saving.set(false),
      });
  }

  protected async remove(a: AnnouncementResponse): Promise<void> {
    const ok = await this.confirm.ask({ title: "Supprimer l'annonce", message: `Supprimer « ${a.title} » ?`, confirmLabel: 'Supprimer', danger: true });
    if (!ok) return;
    this.service.delete(a.id).subscribe(() => {
      this.toast.success('Annonce supprimée');
      this.load(this.page()?.page ?? 0);
    });
  }
}
