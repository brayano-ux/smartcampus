import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { CampusEvent } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI, isoToLocalInput, localInputToIso } from '../../shared';
import { EventsService } from './events.service';

@Component({
  selector: 'app-events-page',
  imports: [...SHARED_UI, ReactiveFormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Événements" subtitle="Conférences, journées culturelles, sport et vie du campus" icon="calendar-check">
      <div class="tabs compact" role="tablist">
        <button type="button" role="tab" [class.active]="upcoming()" (click)="upcoming.set(true); load()">À venir</button>
        <button type="button" role="tab" [class.active]="!upcoming()" (click)="upcoming.set(false); load()">Tous</button>
      </div>
      @if (manager) {
        <button type="button" class="btn btn-primary" (click)="open()"><fa-icon icon="calendar-plus" /> Nouvel événement</button>
      }
    </app-page-header>

    @if (loading()) {
      <app-loading />
    } @else if (!events().length) {
      <div class="card"><app-empty-state [icon]="['far', 'calendar']" title="Aucun événement" message="Aucun événement n'est programmé pour le moment." /></div>
    } @else {
      <div class="grid auto">
        @for (e of events(); track e.id) {
          <article class="card event">
            <div class="date-box">
              <span class="month">{{ e.startAt | date: 'MMM' }}</span>
              <span class="day">{{ e.startAt | date: 'd' }}</span>
            </div>
            <div class="row-between">
              @if (e.registered) {
                <span class="badge success"><fa-icon icon="check" /> Inscrit</span>
              } @else if (isFull(e)) {
                <span class="badge danger">Complet</span>
              } @else {
                <span class="badge">Ouvert</span>
              }
              @if (manager) {
                <div class="row">
                  <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="open(e)" aria-label="Modifier"><fa-icon icon="pen-to-square" /></button>
                  <button type="button" class="btn btn-ghost btn-icon btn-sm text-danger" (click)="remove(e)" aria-label="Supprimer"><fa-icon icon="trash" /></button>
                </div>
              }
            </div>
            <h3>{{ e.title }}</h3>
            @if (e.description) {
              <p class="text-sm text-muted desc">{{ e.description }}</p>
            }
            <ul class="meta text-sm">
              <li><fa-icon icon="clock" /> {{ e.startAt | date: 'EEE d MMM, HH:mm' }} → {{ e.endAt | date: 'HH:mm' }}</li>
              @if (e.location) {
                <li><fa-icon icon="location-dot" /> {{ e.location }}</li>
              }
              <li><fa-icon icon="users" /> {{ e.registeredCount }}{{ e.capacity ? ' / ' + e.capacity : '' }} participant(s)</li>
              @if (e.clubName) {
                <li><fa-icon icon="people-group" /> {{ e.clubName }}</li>
              }
            </ul>
            @if (e.capacity) {
              <div class="bar"><span [style.width.%]="(e.registeredCount / e.capacity) * 100"></span></div>
            }
            <div class="mt-1">
              @if (e.registered) {
                <button type="button" class="btn btn-secondary btn-block" (click)="unregister(e)"><fa-icon icon="calendar-xmark" /> Me désinscrire</button>
              } @else {
                <button type="button" class="btn btn-primary btn-block" [disabled]="isFull(e)" (click)="register(e)"><fa-icon icon="ticket" /> S'inscrire</button>
              }
            </div>
          </article>
        }
      </div>
    }

    <app-modal [open]="modalOpen()" [title]="editing() ? 'Modifier l\\'événement' : 'Nouvel événement'" icon="calendar-plus" size="lg" (closed)="modalOpen.set(false)">
      <form id="event-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-grid">
          <div class="field full"><label for="ev-title">Titre <span class="req">*</span></label><input id="ev-title" class="input" formControlName="title" /><app-field-error [control]="form.controls.title" /></div>
          <div class="field full"><label for="ev-desc">Description</label><textarea id="ev-desc" class="textarea" formControlName="description"></textarea></div>
          <div class="field"><label for="ev-start">Début <span class="req">*</span></label><input id="ev-start" type="datetime-local" class="input" formControlName="startAt" /><app-field-error [control]="form.controls.startAt" /></div>
          <div class="field"><label for="ev-end">Fin <span class="req">*</span></label><input id="ev-end" type="datetime-local" class="input" formControlName="endAt" /><app-field-error [control]="form.controls.endAt" /></div>
          <div class="field"><label for="ev-loc">Lieu</label><input id="ev-loc" class="input" formControlName="location" placeholder="Amphi A, Stade…" /></div>
          <div class="field"><label for="ev-cap">Capacité</label><input id="ev-cap" type="number" class="input" formControlName="capacity" min="1" /><span class="hint">Vide = illimitée</span><app-field-error [control]="form.controls.capacity" /></div>
        </div>
        @if (formError()) {
          <div class="alert danger mt-2"><fa-icon icon="triangle-exclamation" /> {{ formError() }}</div>
        }
      </form>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="modalOpen.set(false)">Annuler</button>
        <button type="submit" form="event-form" class="btn btn-primary" [disabled]="saving()"><fa-icon icon="floppy-disk" /> Enregistrer</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .tabs.compact { margin: 0; border: none; }
    .event { position: relative; display: flex; flex-direction: column; gap: 0.5rem; }
    .event h3 { margin: 0.25rem 4rem 0 0; }
    .date-box {
      position: absolute; top: 1rem; right: 1rem; display: flex; flex-direction: column; align-items: center;
      width: 3.25rem; padding: 0.3rem; border-radius: var(--sc-radius); background: var(--sc-primary-tint); color: var(--sc-navy);
    }
    .event > .row-between { margin-right: 4rem; }
    .month { font-size: var(--sc-fs-xs); text-transform: uppercase; font-weight: 700; }
    .day { font-size: 1.35rem; font-weight: 800; line-height: 1; }
    .desc { margin: 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .meta { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.25rem; color: var(--sc-ink-soft); }
    .meta fa-icon { color: var(--sc-primary-strong); margin-right: 0.3rem; }
    .bar { height: 6px; border-radius: 999px; background: var(--sc-primary-tint); overflow: hidden; }
    .bar span { display: block; height: 100%; background: var(--sc-primary); }
    .mt-1 { margin-top: auto !important; padding-top: 0.5rem; }
  `,
})
export class EventsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(EventsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  protected readonly manager = this.auth.hasRole('ADMIN', 'SCOLARITE');
  protected readonly events = signal<CampusEvent[]>([]);
  protected readonly upcoming = signal(true);
  protected readonly loading = signal(true);
  protected readonly modalOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly editing = signal<CampusEvent | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    location: ['', Validators.maxLength(150)],
    startAt: ['', Validators.required],
    endAt: ['', Validators.required],
    capacity: [null as number | null, Validators.min(1)],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.list(this.upcoming()).subscribe({
      next: (e) => {
        this.events.set(e);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected isFull(e: CampusEvent): boolean {
    return !!e.capacity && e.registeredCount >= e.capacity;
  }

  protected register(e: CampusEvent): void {
    this.service.register(e.id).subscribe({
      next: () => {
        this.toast.success('Inscription confirmée', e.title);
        this.load();
      },
      error: () => this.load(),
    });
  }

  protected unregister(e: CampusEvent): void {
    this.service.unregister(e.id).subscribe(() => {
      this.toast.info('Désinscription effectuée', e.title);
      this.load();
    });
  }

  protected open(e?: CampusEvent): void {
    this.editing.set(e ?? null);
    this.formError.set(null);
    this.form.reset({
      title: e?.title ?? '',
      description: e?.description ?? '',
      location: e?.location ?? '',
      startAt: isoToLocalInput(e?.startAt),
      endAt: isoToLocalInput(e?.endAt),
      capacity: e?.capacity ?? null,
    });
    this.modalOpen.set(true);
  }

  protected save(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.endAt! <= v.startAt!) {
      this.formError.set('La fin doit être postérieure au début.');
      return;
    }
    const editing = this.editing();
    this.saving.set(true);
    this.service
      .save(
        {
          title: v.title!.trim(),
          description: v.description?.trim() || null,
          location: v.location?.trim() || null,
          startAt: localInputToIso(v.startAt)!,
          endAt: localInputToIso(v.endAt)!,
          capacity: v.capacity ? Number(v.capacity) : null,
        },
        editing?.id,
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modalOpen.set(false);
          this.toast.success(editing ? 'Événement modifié' : 'Événement créé');
          this.load();
        },
        error: () => this.saving.set(false),
      });
  }

  protected async remove(e: CampusEvent): Promise<void> {
    const ok = await this.confirm.ask({ title: "Supprimer l'événement", message: `Supprimer « ${e.title} » et toutes les inscriptions ?`, confirmLabel: 'Supprimer', danger: true });
    if (!ok) return;
    this.service.delete(e.id).subscribe(() => {
      this.toast.success('Événement supprimé');
      this.load();
    });
  }
}
