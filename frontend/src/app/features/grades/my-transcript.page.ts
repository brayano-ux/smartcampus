import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicYear, TranscriptResponse } from '../../core/models';
import { AcademicService } from '../../core/services/academic.service';
import { SHARED_UI } from '../../shared';
import { GradesService } from './grades.service';
import { TranscriptViewComponent } from './transcript-view.component';

@Component({
  selector: 'app-my-transcript-page',
  imports: [...SHARED_UI, FormsModule, TranscriptViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes notes" subtitle="Relevé de notes (évaluations publiées)" icon="graduation-cap">
      <div class="field">
        <label for="year" class="sr-only">Année académique</label>
        <select id="year" class="select" [ngModel]="yearId()" (ngModelChange)="yearId.set($event); load()">
          <option [ngValue]="null">Année en cours</option>
          @for (y of years(); track y.id) {
            <option [ngValue]="y.id">{{ y.label }}</option>
          }
        </select>
      </div>
      <button type="button" class="btn btn-secondary" (click)="print()"><fa-icon icon="file-lines" /> Imprimer</button>
    </app-page-header>

    @if (loading()) {
      <app-loading label="Chargement du relevé…" />
    } @else if (transcript(); as t) {
      @if (t.courses.length) {
        <app-transcript-view [transcript]="t" />
      } @else {
        <div class="card"><app-empty-state icon="graduation-cap" title="Aucune note pour le moment" message="Vos notes apparaîtront dès que vos enseignants les auront publiées." /></div>
      }
    } @else {
      <div class="card"><app-empty-state icon="graduation-cap" title="Relevé indisponible" message="Aucune inscription validée n'a été trouvée pour cette année." /></div>
    }
  `,
})
export class MyTranscriptPage implements OnInit {
  private readonly service = inject(GradesService);
  private readonly academic = inject(AcademicService);

  protected readonly transcript = signal<TranscriptResponse | null>(null);
  protected readonly years = signal<AcademicYear[]>([]);
  protected readonly yearId = signal<number | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.academic.academicYears().subscribe((y) => this.years.set(y));
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.myTranscript(this.yearId()).subscribe({
      next: (t) => {
        this.transcript.set(t);
        this.loading.set(false);
      },
      error: () => {
        this.transcript.set(null);
        this.loading.set(false);
      },
    });
  }

  protected print(): void {
    window.print();
  }
}
