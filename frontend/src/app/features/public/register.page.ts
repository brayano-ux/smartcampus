import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage, problemOf } from '../../core/http/api.utils';
import { Gender, PublicProgram, RegisterRequest } from '../../core/models';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { LoadingComponent } from '../../shared/components/loading.component';
import { PHONE_PATTERN, matchFields, passwordStrength } from '../../shared/validators';
import { RegistrationService } from './registration.service';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, FaIconComponent, FieldErrorComponent, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.page.html',
  styleUrl: './register.page.scss',
})
export class RegisterPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly registration = inject(RegistrationService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly programs = signal<PublicProgram[]>([]);
  protected readonly loadingPrograms = signal(true);
  protected readonly programsError = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly registeredEmail = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(80)]],
      lastName: ['', [Validators.required, Validators.maxLength(80)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
      birthDate: ['', Validators.required],
      birthPlace: ['', [Validators.required, Validators.maxLength(100)]],
      gender: ['' as Gender | '', Validators.required],
      address: ['', [Validators.required, Validators.maxLength(255)]],
      programId: [null as number | null, Validators.required],
      levelId: [{ value: null as number | null, disabled: true }, Validators.required],
      password: ['', [Validators.required, passwordStrength]],
      confirmPassword: ['', Validators.required],
      acceptTerms: [false, Validators.requiredTrue],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  private readonly programId = toSignal(this.form.controls.programId.valueChanges, { initialValue: null });

  protected readonly levels = computed(() => {
    const id = Number(this.programId());
    return this.programs().find((p) => p.id === id)?.levels ?? [];
  });

  protected readonly passwordRules = computed(() => {
    const v = this.passwordValue();
    return [
      { ok: v.length >= 8, label: '8 caractères minimum' },
      { ok: /[A-Z]/.test(v), label: 'Une majuscule' },
      { ok: /\d/.test(v), label: 'Un chiffre' },
      { ok: /[^A-Za-z0-9]/.test(v), label: 'Un caractère spécial' },
    ];
  });
  private readonly passwordValue = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });

  protected readonly maxBirthDate = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 14);
    return d.toISOString().slice(0, 10);
  })();

  ngOnInit(): void {
    this.loadPrograms();
    this.form.controls.programId.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((id) => {
      const level = this.form.controls.levelId;
      level.reset(null);
      if (id) level.enable();
      else level.disable();
    });
  }

  protected loadPrograms(): void {
    this.loadingPrograms.set(true);
    this.programsError.set(null);
    this.registration.programs().subscribe({
      next: (programs) => {
        this.programs.set(programs);
        this.loadingPrograms.set(false);
      },
      error: (err) => {
        this.programsError.set(errorMessage(err));
        this.loadingPrograms.set(false);
      },
    });
  }

  protected submit(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Veuillez corriger les champs signalés.');
      return;
    }
    const v = this.form.getRawValue();
    const body: RegisterRequest = {
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: v.email.trim().toLowerCase(),
      password: v.password,
      phone: v.phone.trim(),
      birthDate: v.birthDate,
      birthPlace: v.birthPlace.trim(),
      gender: v.gender as Gender,
      address: v.address.trim(),
      levelId: Number(v.levelId),
    };

    this.submitting.set(true);
    this.registration.register(body).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.registeredEmail.set(res.email);
        window.scrollTo({ top: 0 });
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        if (err.status === 409) {
          const email = this.form.controls.email;
          email.setErrors({ server: 'Cette adresse e-mail est déjà utilisée.' });
          email.markAsTouched();
          this.formError.set('Un compte existe déjà avec cette adresse e-mail. Connectez-vous ou utilisez une autre adresse.');
          return;
        }
        const fieldErrors = problemOf(err)?.errors;
        if (err.status === 400 && fieldErrors) {
          for (const [field, message] of Object.entries(fieldErrors)) {
            const control = this.form.get(field);
            control?.setErrors({ server: message });
            control?.markAsTouched();
          }
        }
        this.formError.set(errorMessage(err));
      },
    });
  }

  protected login(): void {
    void this.auth.login('/app');
  }
}
