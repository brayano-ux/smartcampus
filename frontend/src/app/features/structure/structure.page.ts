import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { Observable } from 'rxjs';
import { AcademicYear, Department, Level, Program, Teacher } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService, SHARED_UI, labelOf, optionsOf } from '../../shared';

type TabKey = 'departments' | 'programs' | 'levels' | 'courses' | 'rooms' | 'years';
type Row = { id: number } & Record<string, unknown>;

interface Option {
  value: string | number;
  label: string;
}

interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'select' | 'date';
  required?: boolean;
  options?: () => Option[];
  nullable?: boolean;
  full?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
}

interface ColumnDef {
  key: string;
  label: string;
  format?: (row: Row) => string;
  mono?: boolean;
}

interface EntityDef {
  key: TabKey;
  label: string;
  singular: string;
  icon: IconProp;
  columns: ColumnDef[];
  fields: FieldDef[];
  load: () => Observable<Row[]>;
  save: (body: Record<string, unknown>, id?: number) => Observable<unknown>;
  remove: (id: number) => Observable<void>;
}

/** Structure académique : départements, filières, niveaux, matières, salles, années (ADMIN, SCOLARITE). */
@Component({
  selector: 'app-structure-page',
  imports: [...SHARED_UI, FormsModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './structure.page.html',
})
export class StructurePage implements OnInit {
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  // Données de référence pour les listes déroulantes
  private readonly departments = signal<Department[]>([]);
  private readonly programs = signal<Program[]>([]);
  private readonly levels = signal<Level[]>([]);
  private readonly teachers = signal<Teacher[]>([]);

  private readonly departmentOptions = () => this.departments().map((d) => ({ value: d.id, label: d.name }));
  private readonly programOptions = () => this.programs().map((p) => ({ value: p.id, label: p.name }));
  private readonly levelOptions = () => this.levels().map((l) => ({ value: l.id, label: `${l.programName} — ${l.name}` }));
  private readonly teacherOptions = () => this.teachers().map((t) => ({ value: t.id, label: `${t.lastName} ${t.firstName}` }));

  protected readonly entities: EntityDef[] = [
    {
      key: 'departments',
      label: 'Départements',
      singular: 'département',
      icon: 'building',
      columns: [
        { key: 'code', label: 'Code', mono: true },
        { key: 'name', label: 'Nom' },
        { key: 'headTeacherName', label: 'Chef de département' },
      ],
      fields: [
        { key: 'code', label: 'Code', type: 'text', required: true, placeholder: 'INFO' },
        { key: 'name', label: 'Nom', type: 'text', required: true },
        { key: 'headTeacherId', label: 'Chef de département', type: 'select', options: this.teacherOptions, nullable: true },
        { key: 'description', label: 'Description', type: 'textarea', full: true },
      ],
      load: () => this.academic.departments() as unknown as Observable<Row[]>,
      save: (b, id) => this.academic.saveDepartment(b as never, id),
      remove: (id) => this.academic.deleteDepartment(id),
    },
    {
      key: 'programs',
      label: 'Filières',
      singular: 'filière',
      icon: 'sitemap',
      columns: [
        { key: 'code', label: 'Code', mono: true },
        { key: 'name', label: 'Nom' },
        { key: 'degreeType', label: 'Diplôme', format: (r) => labelOf('degreeType', r['degreeType'] as string) },
        { key: 'durationYears', label: 'Durée', format: (r) => `${r['durationYears']} an(s)` },
        { key: 'departmentName', label: 'Département' },
      ],
      fields: [
        { key: 'code', label: 'Code', type: 'text', required: true, placeholder: 'GL' },
        { key: 'name', label: 'Nom', type: 'text', required: true, placeholder: 'Licence Génie Logiciel' },
        { key: 'degreeType', label: 'Diplôme', type: 'select', required: true, options: () => optionsOf('degreeType') },
        { key: 'durationYears', label: 'Durée (années)', type: 'number', required: true, min: 1, max: 8 },
        { key: 'departmentId', label: 'Département', type: 'select', required: true, options: this.departmentOptions, full: true },
      ],
      load: () => this.academic.programs() as unknown as Observable<Row[]>,
      save: (b, id) => this.academic.saveProgram(b as never, id),
      remove: (id) => this.academic.deleteProgram(id),
    },
    {
      key: 'levels',
      label: 'Niveaux',
      singular: 'niveau',
      icon: 'layer-group',
      columns: [
        { key: 'code', label: 'Code', mono: true },
        { key: 'name', label: 'Nom' },
        { key: 'yearOrder', label: 'Année', format: (r) => `${r['yearOrder']}e année` },
        { key: 'programName', label: 'Filière' },
      ],
      fields: [
        { key: 'code', label: 'Code', type: 'text', required: true, placeholder: 'L1' },
        { key: 'name', label: 'Nom', type: 'text', required: true, placeholder: 'Licence 1' },
        { key: 'yearOrder', label: "Ordre (année d'étude)", type: 'number', required: true, min: 1, max: 8 },
        { key: 'programId', label: 'Filière', type: 'select', required: true, options: this.programOptions },
      ],
      load: () => this.academic.levels() as unknown as Observable<Row[]>,
      save: (b, id) => this.academic.saveLevel(b as never, id),
      remove: (id) => this.academic.deleteLevel(id),
    },
    {
      key: 'courses',
      label: 'Matières',
      singular: 'matière',
      icon: 'book',
      columns: [
        { key: 'code', label: 'Code', mono: true },
        { key: 'title', label: 'Intitulé' },
        { key: 'levelName', label: 'Niveau' },
        { key: 'semester', label: 'Sem.', format: (r) => `S${r['semester']}` },
        { key: 'credits', label: 'Crédits' },
        { key: 'coefficient', label: 'Coef.' },
        { key: 'teacherName', label: 'Enseignant' },
      ],
      fields: [
        { key: 'code', label: 'Code', type: 'text', required: true, placeholder: 'GL101' },
        { key: 'title', label: 'Intitulé', type: 'text', required: true },
        { key: 'levelId', label: 'Niveau', type: 'select', required: true, options: this.levelOptions },
        { key: 'semester', label: 'Semestre', type: 'select', required: true, options: () => [{ value: 1, label: 'Semestre 1' }, { value: 2, label: 'Semestre 2' }] },
        { key: 'credits', label: 'Crédits', type: 'number', required: true, min: 1, max: 30 },
        { key: 'coefficient', label: 'Coefficient', type: 'number', required: true, min: 0.5, max: 10 },
        { key: 'hours', label: 'Volume horaire', type: 'number', required: true, min: 0, max: 500 },
        { key: 'teacherId', label: 'Enseignant', type: 'select', options: this.teacherOptions, nullable: true },
      ],
      load: () => this.academic.courses() as unknown as Observable<Row[]>,
      save: (b, id) => this.academic.saveCourse(b as never, id),
      remove: (id) => this.academic.deleteCourse(id),
    },
    {
      key: 'rooms',
      label: 'Salles',
      singular: 'salle',
      icon: 'door-open',
      columns: [
        { key: 'code', label: 'Code', mono: true },
        { key: 'name', label: 'Nom' },
        { key: 'building', label: 'Bâtiment' },
        { key: 'type', label: 'Type', format: (r) => labelOf('roomType', r['type'] as string) },
        { key: 'capacity', label: 'Capacité', format: (r) => `${r['capacity']} places` },
      ],
      fields: [
        { key: 'code', label: 'Code', type: 'text', required: true, placeholder: 'AMPHI-A' },
        { key: 'name', label: 'Nom', type: 'text', required: true },
        { key: 'building', label: 'Bâtiment', type: 'text' },
        { key: 'type', label: 'Type', type: 'select', required: true, options: () => optionsOf('roomType') },
        { key: 'capacity', label: 'Capacité', type: 'number', required: true, min: 1, max: 5000 },
      ],
      load: () => this.academic.rooms() as unknown as Observable<Row[]>,
      save: (b, id) => this.academic.saveRoom(b as never, id),
      remove: (id) => this.academic.deleteRoom(id),
    },
    {
      key: 'years',
      label: 'Années académiques',
      singular: 'année académique',
      icon: 'calendar-days',
      columns: [
        { key: 'label', label: 'Libellé' },
        { key: 'startDate', label: 'Début' },
        { key: 'endDate', label: 'Fin' },
      ],
      fields: [
        { key: 'label', label: 'Libellé', type: 'text', required: true, placeholder: '2026-2027', full: true },
        { key: 'startDate', label: 'Date de début', type: 'date', required: true },
        { key: 'endDate', label: 'Date de fin', type: 'date', required: true },
      ],
      load: () => this.academic.academicYears() as unknown as Observable<Row[]>,
      save: (b, id) => this.academic.saveAcademicYear(b as never, id),
      remove: (id) => this.academic.deleteAcademicYear(id),
    },
  ];

  protected readonly tab = signal<TabKey>('departments');
  protected readonly entity = computed(() => this.entities.find((e) => e.key === this.tab())!);
  protected readonly rows = signal<Row[]>([]);
  protected readonly loading = signal(true);
  protected readonly query = signal('');
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.rows();
    return this.rows().filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q)));
  });

  protected readonly modalOpen = signal(false);
  protected readonly editing = signal<Row | null>(null);
  protected readonly saving = signal(false);
  protected form = new FormGroup<Record<string, FormControl<unknown>>>({});

  ngOnInit(): void {
    this.refreshReferences();
    this.load();
  }

  protected select(tab: TabKey): void {
    this.tab.set(tab);
    this.query.set('');
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.entity()
      .load()
      .subscribe({
        next: (rows) => {
          this.rows.set(rows);
          this.loading.set(false);
        },
        error: () => {
          this.rows.set([]);
          this.loading.set(false);
        },
      });
  }

  private refreshReferences(): void {
    this.academic.departments().subscribe((d) => this.departments.set(d));
    this.academic.programs().subscribe((p) => this.programs.set(p));
    this.academic.levels().subscribe((l) => this.levels.set(l));
    this.academic.teachers().subscribe((t) => this.teachers.set(t));
  }

  protected cell(row: Row, col: ColumnDef): string {
    if (col.format) return col.format(row);
    const v = row[col.key];
    return v === null || v === undefined || v === '' ? '—' : String(v);
  }

  protected open(row?: Row): void {
    const controls: Record<string, FormControl<unknown>> = {};
    for (const f of this.entity().fields) {
      const validators: ValidatorFn[] = [];
      if (f.required) validators.push(Validators.required);
      if (f.min !== undefined) validators.push(Validators.min(f.min));
      if (f.max !== undefined) validators.push(Validators.max(f.max));
      const initial = row ? (row[f.key] ?? (f.type === 'select' ? null : '')) : f.type === 'select' ? null : '';
      controls[f.key] = new FormControl<unknown>(initial, validators);
    }
    this.form = new FormGroup(controls);
    this.editing.set(row ?? null);
    this.modalOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const body: Record<string, unknown> = {};
    for (const f of this.entity().fields) {
      let v = this.form.controls[f.key]!.value;
      if (typeof v === 'string') v = v.trim();
      if (v === '' || v === undefined) v = null;
      if (f.type === 'number' && v !== null) v = Number(v);
      body[f.key] = v;
    }
    const editing = this.editing();
    const entity = this.entity();
    this.saving.set(true);
    entity.save(body, editing?.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.toast.success(editing ? 'Modifications enregistrées' : `Nouveau ${entity.singular} ajouté`);
        this.load();
        this.refreshReferences();
      },
      error: () => this.saving.set(false),
    });
  }

  protected async remove(row: Row): Promise<void> {
    const entity = this.entity();
    const name = String(row['name'] ?? row['title'] ?? row['label'] ?? row['code'] ?? '');
    const ok = await this.confirm.ask({
      title: `Supprimer : ${entity.singular}`,
      message: `Supprimer « ${name} » ? Impossible si des données en dépendent (inscriptions, créneaux…).`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    entity.remove(row.id).subscribe(() => {
      this.toast.success('Élément supprimé');
      this.load();
      this.refreshReferences();
    });
  }

  protected async setCurrent(row: Row): Promise<void> {
    const year = row as unknown as AcademicYear;
    const ok = await this.confirm.ask({
      title: 'Année courante',
      message: `Définir ${year.label} comme année académique courante ? Les emplois du temps, inscriptions et relevés l'utiliseront par défaut.`,
      confirmLabel: 'Définir comme courante',
    });
    if (!ok) return;
    this.academic.setCurrentAcademicYear(year.id).subscribe(() => {
      this.toast.success('Année courante mise à jour', year.label);
      this.load();
    });
  }
}
