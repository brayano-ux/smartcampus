import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

/** État vide illustré par une icône, avec actions optionnelles projetées. */
@Component({
  selector: 'app-empty-state',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty" role="status">
      <span class="icon"><fa-icon [icon]="icon()" /></span>
      <p class="title">{{ title() }}</p>
      @if (message()) {
        <p class="text-muted text-sm">{{ message() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 2.5rem 1rem; }
    .icon {
      display: grid; place-items: center; width: 4rem; height: 4rem; border-radius: 50%;
      background: var(--sc-primary-tint); color: var(--sc-primary-strong); font-size: 1.6rem; margin-bottom: 0.75rem;
    }
    .title { font-weight: 600; margin: 0 0 0.25rem; color: var(--sc-ink); }
    p { max-width: 420px; }
  `,
})
export class EmptyStateComponent {
  readonly icon = input<IconProp>(['far', 'folder-open']);
  readonly title = input('Aucun élément');
  readonly message = input<string>();
}
