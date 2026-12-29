import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { TranscriptCourse, TranscriptResponse } from '../../core/models';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { GradePipe, LabelPipe } from '../../shared/pipes';

/** Affichage d'un relevé de notes : synthèse + tableau par semestre. */
@Component({
  selector: 'app-transcript-view',
  imports: [FaIconComponent, StatCardComponent, GradePipe, LabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let t = transcript();
    <div class="grid cols-4 mb-2">
      <app-stat-card label="Moyenne générale" [value]="(t.generalAverage | grade) + ' / 20'" icon="chart-line"
        [tone]="(t.generalAverage ?? 0) >= 10 ? 'success' : 'danger'" />
      <app-stat-card label="Crédits acquis" [value]="t.creditsEarned + ' / ' + t.creditsTotal" icon="award" tone="navy" />
      <app-stat-card label="Matières validées" [value]="validatedCount() + ' / ' + t.courses.length" icon="circle-check" tone="success" />
      <app-stat-card label="Niveau" [value]="t.levelName || '—'" icon="layer-group" />
    </div>

    <div class="progress card mb-2" aria-label="Progression des crédits">
      <div class="row-between text-sm">
        <span class="fw-600"><fa-icon icon="graduation-cap" /> Progression des crédits — {{ t.academicYearLabel }}</span>
        <span>{{ percent() }} %</span>
      </div>
      <div class="bar"><span [style.width.%]="percent()"></span></div>
    </div>

    @for (sem of semesters(); track sem.semester) {
      <section class="card flush mb-2">
        <div class="card-header">
          <h3><span class="card-icon"><fa-icon icon="book" /></span> Semestre {{ sem.semester }}</h3>
          <span class="text-sm text-muted">{{ sem.credits }} crédits</span>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Matière</th>
                <th>Évaluations</th>
                <th class="text-right">Crédits</th>
                <th class="text-right">Coef.</th>
                <th class="text-right">Moyenne</th>
                <th>Décision</th>
              </tr>
            </thead>
            <tbody>
              @for (c of sem.courses; track c.courseId) {
                <tr>
                  <td><span class="mono text-xs text-muted">{{ c.code }}</span><br /><span class="fw-600">{{ c.title }}</span></td>
                  <td>
                    @for (g of c.grades; track $index) {
                      <span class="chip" [title]="(g.type | label: 'evaluationType') + ' — ' + g.weight + ' %'">
                        {{ g.evaluationTitle }} : <strong>{{ g.value | grade }}</strong>
                      </span>
                    } @empty {
                      <span class="text-muted text-sm">Aucune note publiée</span>
                    }
                  </td>
                  <td class="text-right">{{ c.credits }}</td>
                  <td class="text-right">{{ c.coefficient }}</td>
                  <td class="text-right fw-600" [class.text-danger]="c.average !== null && c.average < 10">{{ c.average | grade }}</td>
                  <td>
                    @if (c.average === null) {
                      <span class="badge neutral">En attente</span>
                    } @else if (c.validated) {
                      <span class="badge success"><fa-icon icon="check" /> Validée</span>
                    } @else {
                      <span class="badge danger"><fa-icon icon="xmark" /> Non validée</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
  styles: `
    .bar { height: 10px; border-radius: 999px; background: var(--sc-primary-tint); overflow: hidden; margin-top: 0.6rem; }
    .bar span { display: block; height: 100%; background: linear-gradient(90deg, var(--sc-primary), var(--sc-primary-strong)); border-radius: 999px; }
    .chip {
      display: inline-block; margin: 0.15rem 0.3rem 0.15rem 0; padding: 0.15rem 0.5rem; border-radius: 6px;
      background: var(--sc-primary-tint-2); border: 1px solid var(--sc-border); font-size: var(--sc-fs-xs);
    }
  `,
})
export class TranscriptViewComponent {
  readonly transcript = input.required<TranscriptResponse>();

  protected readonly validatedCount = computed(() => this.transcript().courses.filter((c) => c.validated).length);
  protected readonly percent = computed(() => {
    const t = this.transcript();
    return t.creditsTotal ? Math.round((t.creditsEarned / t.creditsTotal) * 100) : 0;
  });
  protected readonly semesters = computed(() => {
    const groups = new Map<number, TranscriptCourse[]>();
    for (const c of this.transcript().courses) {
      groups.set(c.semester, [...(groups.get(c.semester) ?? []), c]);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a - b)
      .map(([semester, courses]) => ({ semester, courses, credits: courses.reduce((s, c) => s + c.credits, 0) }));
  });
}
