import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CreateUserRequest, Department, PageResponse, Role, UserResponse } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, PHONE_PATTERN, SHARED_UI, optionsOf } from '../../shared';
import { UsersService } from './users.service';

type StaffRole = Exclude<Role, 'ETUDIANT'>;

@Component({
  selector: 'app-users-page',
  imports: [...SHARED_UI, FormsModule, ReactiveFormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users.page.html',
})
export class UsersPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(UsersService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<void>();

  protected readonly roles = optionsOf('role');
  protected readonly staffRoles = this.roles.filter((r) => r.value !== 'ETUDIANT');
  protected readonly page = signal<PageResponse<UserResponse> | null>(null);
  protected readonly loading = signal(true);
  protected readonly role = signal<Role | null>(null);
  protected readonly search = signal('');
  protected readonly departments = signal<Department[]>([]);

  protected readonly createOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly editing = signal<UserResponse | null>(null);

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(PHONE_PATTERN)],
    role: ['ENSEIGNANT' as StaffRole, Validators.required],
    staffNumber: [''],
    grade: [''],
    specialty: [''],
    departmentId: [null as number | null],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    phone: ['', Validators.pattern(PHONE_PATTERN)],
  });

  ngOnInit(): void {
    this.search$.pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
    this.academic.departments().subscribe((d) => this.departments.set(d));
    this.form.controls.role.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((r) => this.applyTeacherValidators(r));
    this.applyTeacherValidators('ENSEIGNANT');
    this.load();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.search$.next();
  }

  protected load(page = 0): void {
    this.loading.set(true);
    this.service.search({ role: this.role(), search: this.search().trim(), page, size: 20 }).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Les champs enseignant sont requis uniquement pour le rôle ENSEIGNANT. */
  private applyTeacherValidators(role: StaffRole | null): void {
    const teacher = role === 'ENSEIGNANT';
    const { staffNumber, departmentId } = this.form.controls;
    staffNumber.setValidators(teacher ? [Validators.required, Validators.maxLength(30)] : []);
    departmentId.setValidators(teacher ? [Validators.required] : []);
    staffNumber.updateValueAndValidity({ emitEvent: false });
    departmentId.updateValueAndValidity({ emitEvent: false });
  }

  protected openCreate(): void {
    this.form.reset({ role: 'ENSEIGNANT', departmentId: null });
    this.applyTeacherValidators('ENSEIGNANT');
    this.createOpen.set(true);
  }

  protected create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const teacher = v.role === 'ENSEIGNANT';
    const body: CreateUserRequest = {
      firstName: v.firstName!.trim(),
      lastName: v.lastName!.trim(),
      email: v.email!.trim().toLowerCase(),
      phone: v.phone?.trim() || null,
      role: v.role!,
      ...(teacher
        ? {
            staffNumber: v.staffNumber!.trim(),
            grade: v.grade?.trim() || null,
            specialty: v.specialty?.trim() || null,
            departmentId: v.departmentId,
          }
        : {}),
    };
    this.saving.set(true);
    this.service.create(body).subscribe({
      next: (u) => {
        this.saving.set(false);
        this.createOpen.set(false);
        if (u.invitationEmailSent === false) {
          this.toast.warning(
            'Compte créé, e-mail non envoyé',
            `L'e-mail d'invitation n'a pas pu partir (SMTP Keycloak non configuré). ${u.email} pourra utiliser « Mot de passe oublié » une fois l'envoi d'e-mails configuré.`,
          );
        } else {
          this.toast.success('Compte créé', `Un e-mail a été envoyé à ${u.email} pour définir le mot de passe.`);
        }
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  protected openEdit(u: UserResponse): void {
    this.editForm.reset({ firstName: u.firstName, lastName: u.lastName, phone: u.phone ?? '' });
    this.editing.set(u);
  }

  protected saveEdit(): void {
    const u = this.editing();
    if (!u) return;
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const v = this.editForm.getRawValue();
    this.service.update(u.id, { firstName: v.firstName.trim(), lastName: v.lastName.trim(), phone: v.phone.trim() || null }).subscribe(() => {
      this.toast.success('Utilisateur modifié');
      this.editing.set(null);
      this.load(this.page()?.page ?? 0);
    });
  }

  protected async toggleActive(u: UserResponse): Promise<void> {
    if (u.id === this.auth.me()?.id) {
      this.toast.warning('Action impossible', 'Vous ne pouvez pas désactiver votre propre compte.');
      return;
    }
    const ok = await this.confirm.ask({
      title: u.active ? 'Désactiver le compte' : 'Réactiver le compte',
      message: u.active
        ? `${u.firstName} ${u.lastName} ne pourra plus se connecter (le compte Keycloak sera aussi désactivé).`
        : `${u.firstName} ${u.lastName} pourra de nouveau se connecter.`,
      confirmLabel: u.active ? 'Désactiver' : 'Réactiver',
      danger: u.active,
    });
    if (!ok) return;
    this.service.setActive(u.id, !u.active).subscribe(() => {
      this.toast.success(u.active ? 'Compte désactivé' : 'Compte réactivé');
      this.load(this.page()?.page ?? 0);
    });
  }
}
