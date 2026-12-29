import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { MeResponse } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { PHONE_PATTERN, SHARED_UI } from '../../shared';
import { ProfileService } from './profile.service';

@Component({
  selector: 'app-profile-page',
  imports: [...SHARED_UI, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mon profil" subtitle="Vos informations personnelles" icon="user" />

    @if (loading()) {
      <app-loading />
    } @else if (me(); as me) {
      <div class="grid cols-3 layout">
        <section class="card identity">
          <span class="avatar big">{{ auth.initials() }}</span>
          <h2>{{ me.firstName }} {{ me.lastName }}</h2>
          <app-status-badge kind="role" [value]="me.role" />
          <dl class="kv mt-2">
            <dt><fa-icon icon="envelope" /> E-mail</dt>
            <dd>{{ me.email }}</dd>
            @if (me.matricule) {
              <dt><fa-icon icon="id-card" /> Matricule</dt>
              <dd class="mono">{{ me.matricule }}</dd>
            }
            <dt><fa-icon icon="phone" /> Téléphone</dt>
            <dd>{{ me.phone || '—' }}</dd>
            <dt><fa-icon icon="shield-halved" /> Compte</dt>
            <dd>
              @if (me.active) {
                <span class="badge success">Actif</span>
              } @else {
                <span class="badge danger">Désactivé</span>
              }
            </dd>
          </dl>
          <a [href]="auth.accountUrl()" target="_blank" rel="noopener" class="btn btn-secondary btn-block mt-2">
            <fa-icon icon="key" /> Mot de passe et sessions
          </a>
        </section>

        <section class="card span-2">
          <div class="card-header">
            <h2><span class="card-icon"><fa-icon icon="pen-to-square" /></span> Modifier mes informations</h2>
          </div>
          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="form-grid">
              <div class="field">
                <label for="lastName">Nom <span class="req">*</span></label>
                <input id="lastName" class="input" formControlName="lastName" />
                <app-field-error [control]="form.controls.lastName" />
              </div>
              <div class="field">
                <label for="firstName">Prénom(s) <span class="req">*</span></label>
                <input id="firstName" class="input" formControlName="firstName" />
                <app-field-error [control]="form.controls.firstName" />
              </div>
              <div class="field">
                <label for="phone">Téléphone</label>
                <input id="phone" type="tel" class="input" formControlName="phone" placeholder="+237 6XX XX XX XX" />
                <app-field-error [control]="form.controls.phone" patternMessage="Numéro de téléphone invalide." />
              </div>
              <div class="field">
                <label for="email">E-mail</label>
                <input id="email" class="input" [value]="me.email" disabled />
                <span class="hint">L'adresse e-mail est votre identifiant : contactez la scolarité pour la modifier.</span>
              </div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn btn-secondary" (click)="reset(me)" [disabled]="saving()">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="saving() || form.pristine">
                <fa-icon icon="floppy-disk" /> Enregistrer
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `,
  styles: `
    .layout { align-items: start; }
    .span-2 { grid-column: span 2; }
    @media (max-width: 992px) { .span-2 { grid-column: auto; } }
    .identity { text-align: center; .kv { text-align: left; } h2 { margin: 0.75rem 0 0.4rem; } }
    .avatar.big { width: 84px; height: 84px; font-size: 1.75rem; }
    dt fa-icon { color: var(--sc-primary-strong); margin-right: 0.25rem; }
  `,
})
export class ProfilePage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(ProfileService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly me = signal<MeResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', Validators.pattern(PHONE_PATTERN)],
  });

  ngOnInit(): void {
    this.service.get().subscribe({
      next: (me) => {
        this.me.set(me);
        this.reset(me);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected reset(me: MeResponse): void {
    this.form.reset({ firstName: me.firstName, lastName: me.lastName, phone: me.phone ?? '' });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.service
      .update({ firstName: v.firstName.trim(), lastName: v.lastName.trim(), phone: v.phone.trim() || null })
      .subscribe({
        next: (me) => {
          this.me.set(me);
          this.auth.me.set(me);
          this.reset(me);
          this.saving.set(false);
          this.toast.success('Profil mis à jour');
        },
        error: () => this.saving.set(false),
      });
  }
}
