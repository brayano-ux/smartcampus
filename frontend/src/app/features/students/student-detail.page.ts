import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Gender, StudentResponse, TranscriptResponse } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { PHONE_PATTERN, SHARED_UI } from '../../shared';
import { GradesService } from '../grades/grades.service';
import { TranscriptViewComponent } from '../grades/transcript-view.component';
import { StudentsService } from './students.service';

@Component({
  selector: 'app-student-detail-page',
  imports: [...SHARED_UI, RouterLink, DatePipe, ReactiveFormsModule, TranscriptViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/app/etudiants" class="btn btn-ghost btn-sm mb-2"><fa-icon icon="arrow-left" /> Retour à la liste</a>

    @if (loading()) {
      <app-loading />
    } @else if (student(); as s) {
      <app-page-header [title]="s.lastName + ' ' + s.firstName" [subtitle]="(s.matricule || 'Sans matricule') + ' · ' + (s.currentLevel || 'Niveau non défini')" icon="user-graduate">
        @if (canEdit) {
          <button type="button" class="btn btn-secondary" (click)="openEdit(s)"><fa-icon icon="pen-to-square" /> Modifier</button>
        }
      </app-page-header>

      <div class="tabs" role="tablist">
        <button type="button" role="tab" [class.active]="tab() === 'info'" (click)="tab.set('info')"><fa-icon icon="id-card" /> Informations</button>
        @if (canSeeTranscript) {
          <button type="button" role="tab" [class.active]="tab() === 'transcript'" (click)="showTranscript()"><fa-icon icon="graduation-cap" /> Relevé de notes</button>
        }
      </div>

      @if (tab() === 'info') {
        <div class="grid cols-2">
          <section class="card">
            <h3><fa-icon icon="user" /> État civil</h3>
            <dl class="kv">
              <dt>Nom complet</dt><dd>{{ s.lastName }} {{ s.firstName }}</dd>
              <dt>Sexe</dt><dd>{{ s.gender | label: 'gender' }}</dd>
              <dt>Né(e) le</dt><dd>{{ s.birthDate ? (s.birthDate | date: 'd MMMM y') : '—' }} {{ s.birthPlace ? 'à ' + s.birthPlace : '' }}</dd>
              <dt>Adresse</dt><dd>{{ s.address || '—' }}</dd>
            </dl>
          </section>
          <section class="card">
            <h3><fa-icon icon="phone" /> Contacts</h3>
            <dl class="kv">
              <dt>E-mail</dt><dd>{{ s.email }}</dd>
              <dt>Téléphone</dt><dd>{{ s.phone || '—' }}</dd>
              <dt>Tuteur</dt><dd>{{ s.guardianName || '—' }}</dd>
              <dt>Tél. tuteur</dt><dd>{{ s.guardianPhone || '—' }}</dd>
            </dl>
          </section>
        </div>
      } @else {
        @if (transcriptLoading()) {
          <app-loading label="Chargement du relevé…" />
        } @else if (transcript(); as t) {
          <app-transcript-view [transcript]="t" />
        } @else {
          <div class="card"><app-empty-state icon="graduation-cap" title="Aucun relevé" message="Aucune note pour l'année en cours." /></div>
        }
      }
    } @else {
      <div class="card"><app-empty-state icon="user-xmark" title="Étudiant introuvable" /></div>
    }

    <app-modal [open]="editOpen()" title="Modifier le dossier étudiant" icon="pen-to-square" size="lg" (closed)="editOpen.set(false)">
      <form id="student-form" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="form-grid">
          <div class="field"><label for="ln">Nom <span class="req">*</span></label><input id="ln" class="input" formControlName="lastName" /><app-field-error [control]="form.controls.lastName" /></div>
          <div class="field"><label for="fn">Prénom(s) <span class="req">*</span></label><input id="fn" class="input" formControlName="firstName" /><app-field-error [control]="form.controls.firstName" /></div>
          <div class="field"><label for="ph">Téléphone</label><input id="ph" class="input" formControlName="phone" /><app-field-error [control]="form.controls.phone" patternMessage="Numéro invalide." /></div>
          <div class="field">
            <label for="g">Sexe</label>
            <select id="g" class="select" formControlName="gender"><option [ngValue]="null">—</option><option value="M">Masculin</option><option value="F">Féminin</option></select>
          </div>
          <div class="field"><label for="bd">Date de naissance</label><input id="bd" type="date" class="input" formControlName="birthDate" /></div>
          <div class="field"><label for="bp">Lieu de naissance</label><input id="bp" class="input" formControlName="birthPlace" /></div>
          <div class="field full"><label for="ad">Adresse</label><input id="ad" class="input" formControlName="address" /></div>
          <div class="field"><label for="gn">Nom du tuteur</label><input id="gn" class="input" formControlName="guardianName" /></div>
          <div class="field"><label for="gp">Téléphone du tuteur</label><input id="gp" class="input" formControlName="guardianPhone" /><app-field-error [control]="form.controls.guardianPhone" patternMessage="Numéro invalide." /></div>
        </div>
      </form>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="editOpen.set(false)">Annuler</button>
        <button type="submit" form="student-form" class="btn btn-primary" [disabled]="saving()"><fa-icon icon="floppy-disk" /> Enregistrer</button>
      </ng-container>
    </app-modal>
  `,
  styles: `h3 { display: flex; gap: 0.5rem; align-items: center; fa-icon { color: var(--sc-primary-strong); } }`,
})
export class StudentDetailPage implements OnInit {
  readonly id = input.required<string>();

  private readonly auth = inject(AuthService);
  private readonly service = inject(StudentsService);
  private readonly grades = inject(GradesService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly canEdit = this.auth.hasRole('ADMIN', 'SCOLARITE');
  protected readonly canSeeTranscript = this.auth.hasRole('ADMIN', 'SCOLARITE');
  protected readonly student = signal<StudentResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly tab = signal<'info' | 'transcript'>('info');
  protected readonly transcript = signal<TranscriptResponse | null>(null);
  protected readonly transcriptLoading = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', Validators.pattern(PHONE_PATTERN)],
    gender: [null as Gender | null],
    birthDate: [''],
    birthPlace: [''],
    address: [''],
    guardianName: [''],
    guardianPhone: ['', Validators.pattern(PHONE_PATTERN)],
  });

  ngOnInit(): void {
    this.service.get(Number(this.id())).subscribe({
      next: (s) => {
        this.student.set(s);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected showTranscript(): void {
    this.tab.set('transcript');
    if (this.transcript() || this.transcriptLoading()) return;
    this.transcriptLoading.set(true);
    this.grades.studentTranscript(Number(this.id())).subscribe({
      next: (t) => {
        this.transcript.set(t);
        this.transcriptLoading.set(false);
      },
      error: () => this.transcriptLoading.set(false),
    });
  }

  protected openEdit(s: StudentResponse): void {
    this.form.reset({
      firstName: s.firstName,
      lastName: s.lastName,
      phone: s.phone ?? '',
      gender: s.gender,
      birthDate: s.birthDate ?? '',
      birthPlace: s.birthPlace ?? '',
      address: s.address ?? '',
      guardianName: s.guardianName ?? '',
      guardianPhone: s.guardianPhone ?? '',
    });
    this.editOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const blank = (x: string | null | undefined) => (x && x.trim() ? x.trim() : null);
    this.saving.set(true);
    this.service
      .update(Number(this.id()), {
        firstName: v.firstName!.trim(),
        lastName: v.lastName!.trim(),
        phone: blank(v.phone),
        gender: v.gender,
        birthDate: blank(v.birthDate),
        birthPlace: blank(v.birthPlace),
        address: blank(v.address),
        guardianName: blank(v.guardianName),
        guardianPhone: blank(v.guardianPhone),
      })
      .subscribe({
        next: (s) => {
          this.student.set(s);
          this.saving.set(false);
          this.editOpen.set(false);
          this.toast.success('Dossier mis à jour');
        },
        error: () => this.saving.set(false),
      });
  }
}
