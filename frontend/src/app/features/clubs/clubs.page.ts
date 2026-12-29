import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { Club } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI } from '../../shared';
import { ClubsService } from './clubs.service';

@Component({
  selector: 'app-clubs-page',
  imports: [...SHARED_UI, FormsModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Clubs & associations" subtitle="Rejoignez la vie associative du campus" icon="people-group">
      @if (admin) {
        <button type="button" class="btn btn-primary" (click)="open()"><fa-icon icon="plus" /> Nouveau club</button>
      }
    </app-page-header>

    <div class="card mb-2">
      <div class="input-icon">
        <fa-icon icon="magnifying-glass" />
        <input class="input" placeholder="Rechercher un club…" [ngModel]="query()" (ngModelChange)="query.set($event)" aria-label="Rechercher un club" />
      </div>
    </div>

    @if (loading()) {
      <app-loading />
    } @else if (!filtered().length) {
      <div class="card"><app-empty-state icon="people-group" title="Aucun club" message="Aucun club ne correspond." /></div>
    } @else {
      <div class="grid auto">
        @for (c of filtered(); track c.id) {
          <article class="card club">
            <div class="row-between">
              <span class="logo">{{ c.name.slice(0, 2).toUpperCase() }}</span>
              @if (c.member) {
                <span class="badge success"><fa-icon icon="check" /> Membre</span>
              }
            </div>
            <h3>{{ c.name }}</h3>
            <p class="text-sm text-muted desc">{{ c.description || 'Pas de description.' }}</p>
            <p class="text-xs text-muted">
              <fa-icon icon="users" /> {{ c.memberCount }} membre(s)
              @if (c.presidentName) {
                · <fa-icon icon="user-tie" /> {{ c.presidentName }}
              }
            </p>
            <div class="row actions">
              @if (student) {
                @if (c.member) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="leave(c)"><fa-icon icon="right-from-bracket" /> Quitter</button>
                } @else {
                  <button type="button" class="btn btn-primary btn-sm" (click)="join(c)"><fa-icon icon="handshake" /> Adhérer</button>
                }
              }
              @if (admin) {
                <span class="spacer"></span>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="open(c)" aria-label="Modifier"><fa-icon icon="pen-to-square" /></button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" (click)="remove(c)" aria-label="Supprimer"><fa-icon icon="trash" /></button>
              }
            </div>
          </article>
        }
      </div>
    }

    <app-modal [open]="modalOpen()" [title]="editing() ? 'Modifier le club' : 'Nouveau club'" icon="people-group" (closed)="modalOpen.set(false)">
      <form id="club-form" [formGroup]="form" (ngSubmit)="save()" class="stack" novalidate>
        <div class="field"><label for="cl-name">Nom <span class="req">*</span></label><input id="cl-name" class="input" formControlName="name" /><app-field-error [control]="form.controls.name" /></div>
        <div class="field"><label for="cl-desc">Description</label><textarea id="cl-desc" class="textarea" formControlName="description"></textarea></div>
      </form>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">Annuler</button>
        <button type="submit" form="club-form" class="btn btn-primary"><fa-icon icon="floppy-disk" /> Enregistrer</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .club { display: flex; flex-direction: column; gap: 0.4rem; }
    .club h3 { margin: 0.4rem 0 0; }
    .club p { margin: 0; }
    .desc { flex: 1; }
    .logo {
      display: grid; place-items: center; width: 3rem; height: 3rem; border-radius: 14px; font-weight: 800;
      background: linear-gradient(135deg, var(--sc-primary), #8fcaf2); color: var(--sc-on-primary);
    }
    .actions { margin-top: 0.5rem; }
  `,
})
export class ClubsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(ClubsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly admin = this.auth.hasRole('ADMIN');
  protected readonly student = this.auth.hasRole('ETUDIANT');
  protected readonly clubs = signal<Club[]>([]);
  protected readonly query = signal('');
  protected readonly loading = signal(true);
  protected readonly modalOpen = signal(false);
  protected readonly editing = signal<Club | null>(null);
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.clubs().filter((c) => !q || `${c.name} ${c.description ?? ''}`.toLowerCase().includes(q));
  });

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.service.list().subscribe({
      next: (c) => {
        this.clubs.set(c);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected join(c: Club): void {
    this.service.join(c.id).subscribe(() => {
      this.toast.success('Bienvenue !', `Vous êtes membre de ${c.name}.`);
      this.load();
    });
  }

  protected async leave(c: Club): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Quitter le club', message: `Quitter « ${c.name} » ?`, confirmLabel: 'Quitter' });
    if (!ok) return;
    this.service.leave(c.id).subscribe(() => {
      this.toast.info('Vous avez quitté le club', c.name);
      this.load();
    });
  }

  protected open(c?: Club): void {
    this.editing.set(c ?? null);
    this.form.reset({ name: c?.name ?? '', description: c?.description ?? '' });
    this.modalOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const editing = this.editing();
    this.service
      .save({ name: v.name.trim(), description: v.description.trim() || null, presidentId: editing?.presidentId ?? null }, editing?.id)
      .subscribe(() => {
        this.toast.success(editing ? 'Club modifié' : 'Club créé');
        this.modalOpen.set(false);
        this.load();
      });
  }

  protected async remove(c: Club): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Supprimer le club', message: `Supprimer « ${c.name} » et ses adhésions ?`, confirmLabel: 'Supprimer', danger: true });
    if (!ok) return;
    this.service.delete(c.id).subscribe(() => {
      this.toast.success('Club supprimé');
      this.load();
    });
  }
}
