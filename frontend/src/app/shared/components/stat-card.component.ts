import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

export type StatTone = 'primary' | 'success' | 'warning' | 'danger' | 'navy';

/** Carte indicateur du tableau de bord. */
@Component({
  selector: 'app-stat-card',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card stat" [class]="'tone-' + tone()">
      <span class="icon"><fa-icon [icon]="icon()" /></span>
      <div>
        <p class="label">{{ label() }}</p>
        <p class="value">{{ value() }}</p>
      </div>
    </article>
  `,
  styles: `
    .stat { display: flex; align-items: center; gap: 1rem; padding: 1.1rem 1.25rem; }
    .icon {
      display: grid; place-items: center; width: 3rem; height: 3rem; border-radius: 12px;
      font-size: 1.25rem; background: var(--sc-primary-tint); color: var(--sc-primary-strong); flex-shrink: 0;
    }
    .label { margin: 0; color: var(--sc-muted); font-size: var(--sc-fs-sm); font-weight: 500; }
    .value { margin: 0; font-size: 1.6rem; font-weight: 700; color: var(--sc-ink); line-height: 1.2; }
    .tone-success .icon { background: var(--sc-success-tint); color: var(--sc-success); }
    .tone-warning .icon { background: var(--sc-warning-tint); color: var(--sc-warning); }
    .tone-danger .icon { background: var(--sc-danger-tint); color: var(--sc-danger); }
    .tone-navy .icon { background: #e1e9f7; color: var(--sc-navy); }
  `,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input<IconProp>('chart-line');
  readonly tone = input<StatTone>('primary');
}
