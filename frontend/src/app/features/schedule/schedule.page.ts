import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessage, problemOf } from '../../core/http/api.utils';
import { Course, Level, Room, ScheduleSlotRequest, ScheduleSlotResponse, SessionType, Teacher } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, DAYS, SHARED_UI } from '../../shared';
import { WeekGridComponent } from '../../shared/components/week-grid.component';
import { ScheduleService } from './schedule.service';

@Component({
  selector: 'app-schedule-page',
  imports: [...SHARED_UI, FormsModule, ReactiveFormsModule, WeekGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './schedule.page.html',
})
export class SchedulePage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(ScheduleService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);

  /** SCOLARITE / ADMIN : consultation par filtres + édition. */
  protected readonly manager = this.auth.hasRole('ADMIN', 'SCOLARITE');
  protected readonly days = DAYS.slice(0, 6);
  protected readonly sessionTypes: SessionType[] = ['CM', 'TD', 'TP'];

  protected readonly slots = signal<ScheduleSlotResponse[]>([]);
  protected readonly loading = signal(true);

  // Filtres (gestionnaires)
  protected readonly levels = signal<Level[]>([]);
  protected readonly teachers = signal<Teacher[]>([]);
  protected readonly rooms = signal<Room[]>([]);
  protected readonly courses = signal<Course[]>([]);
  protected readonly levelId = signal<number | null>(null);
  protected readonly teacherId = signal<number | null>(null);
  protected readonly roomId = signal<number | null>(null);

  protected readonly hasFilter = computed(() => !!(this.levelId() || this.teacherId() || this.roomId()));
  protected readonly totalHours = computed(() =>
    this.slots().reduce((sum, s) => {
      const [sh, sm] = s.startTime.split(':').map(Number);
      const [eh, em] = s.endTime.split(':').map(Number);
      return sum + ((eh! * 60 + em!) - (sh! * 60 + sm!)) / 60;
    }, 0),
  );

  // Formulaire de créneau
  protected readonly modalOpen = signal(false);
  protected readonly editing = signal<ScheduleSlotResponse | null>(null);
  protected readonly saving = signal(false);
  protected readonly conflict = signal<string | null>(null);
  protected readonly form = this.fb.group({
    courseId: [null as number | null, Validators.required],
    roomId: [null as number | null, Validators.required],
    dayOfWeek: [1, Validators.required],
    startTime: ['08:00', Validators.required],
    endTime: ['10:00', Validators.required],
    sessionType: ['CM' as SessionType, Validators.required],
  });

  ngOnInit(): void {
    if (this.manager) {
      this.loading.set(false);
      this.academic.levels().subscribe((l) => this.levels.set(l));
      this.academic.teachers().subscribe((t) => this.teachers.set(t));
      this.academic.rooms().subscribe((r) => this.rooms.set(r));
    } else {
      this.service.mine().subscribe({
        next: (s) => {
          this.slots.set(s);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
    }
  }

  protected search(): void {
    if (!this.hasFilter()) {
      this.slots.set([]);
      return;
    }
    this.loading.set(true);
    this.service.search({ levelId: this.levelId(), teacherId: this.teacherId(), roomId: this.roomId() }).subscribe({
      next: (s) => {
        this.slots.set(s);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    const levelId = this.levelId();
    if (levelId) this.academic.courses({ levelId }).subscribe((c) => this.courses.set(c));
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.conflict.set(null);
    this.form.reset({ courseId: null, roomId: this.roomId(), dayOfWeek: 1, startTime: '08:00', endTime: '10:00', sessionType: 'CM' });
    this.ensureCourses();
    this.modalOpen.set(true);
  }

  protected openEdit(slot: ScheduleSlotResponse): void {
    if (!this.manager) return;
    this.editing.set(slot);
    this.conflict.set(null);
    this.form.reset({
      courseId: slot.courseId,
      roomId: slot.roomId,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime.slice(0, 5),
      endTime: slot.endTime.slice(0, 5),
      sessionType: slot.sessionType,
    });
    this.ensureCourses();
    this.modalOpen.set(true);
  }

  private ensureCourses(): void {
    if (!this.courses().length) {
      this.academic.courses({ levelId: this.levelId() }).subscribe((c) => this.courses.set(c));
    }
  }

  protected save(): void {
    this.conflict.set(null);
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (v.startTime! >= v.endTime!) {
      this.conflict.set("L'heure de fin doit être postérieure à l'heure de début.");
      return;
    }
    const body: ScheduleSlotRequest = {
      courseId: Number(v.courseId),
      roomId: Number(v.roomId),
      dayOfWeek: Number(v.dayOfWeek),
      startTime: v.startTime!,
      endTime: v.endTime!,
      sessionType: v.sessionType!,
    };
    const editing = this.editing();
    this.saving.set(true);
    const request = editing ? this.service.update(editing.id, body) : this.service.create(body);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Créneau modifié' : 'Créneau ajouté');
        this.search();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        if (err.status === 409) {
          this.conflict.set(problemOf(err)?.detail ?? 'Conflit : la salle ou l’enseignant est déjà occupé sur ce créneau.');
        } else {
          this.conflict.set(errorMessage(err));
        }
      },
    });
  }

  protected async remove(): Promise<void> {
    const slot = this.editing();
    if (!slot) return;
    const ok = await this.confirm.ask({
      title: 'Supprimer le créneau',
      message: `Supprimer le créneau ${slot.courseCode} (${DAYS[slot.dayOfWeek - 1]?.label} ${slot.startTime.slice(0, 5)}) ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.service.delete(slot.id).subscribe(() => {
      this.toast.success('Créneau supprimé');
      this.modalOpen.set(false);
      this.search();
    });
  }
}
