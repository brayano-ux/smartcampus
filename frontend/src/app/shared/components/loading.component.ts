import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

/** Indicateur de chargement. */
@Component({
  selector: 'app-loading',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="loading" role="status" aria-live="polite">
      <fa-icon icon="spinner" animation="spin" />
      <span>{{ label() }}</span>
    </div>
  `,
  styles: `
    .loading {
      display: flex; align-items: center; justify-content: center; gap: 0.6rem;
      padding: 2rem 1rem; color: var(--sc-primary-strong); font-size: var(--sc-fs-sm); font-weight: 500;
    }
    fa-icon { font-size: 1.25rem; }
  `,
})
export class LoadingComponent {
  readonly label = input('Chargement…');
}
