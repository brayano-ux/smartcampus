import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

/** En-tête de page : icône, titre, sous-titre et zone d'actions (contenu projeté). */
@Component({
  selector: 'app-page-header',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      <div class="title">
        @if (icon()) {
          <span class="card-icon"><fa-icon [icon]="icon()!" /></span>
        }
        <div>
          <h1>{{ title() }}</h1>
          @if (subtitle()) {
            <p class="text-muted">{{ subtitle() }}</p>
          }
        </div>
      </div>
      <div class="actions"><ng-content /></div>
    </header>
  `,
  styles: `
    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1.5rem;
    }
    .title { display: flex; align-items: center; gap: 0.85rem; }
    .card-icon { width: 2.75rem; height: 2.75rem; font-size: 1.15rem; }
    h1 { margin: 0; }
    p { margin: 0.15rem 0 0; font-size: var(--sc-fs-sm); }
    .actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly icon = input<IconProp>();
}
