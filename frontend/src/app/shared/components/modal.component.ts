import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

/**
 * Fenêtre modale accessible. Usage :
 * <app-modal [open]="show()" title="…" (closed)="show.set(false)">
 *   … contenu …
 *   <ng-container modal-footer> boutons </ng-container>
 * </app-modal>
 */
@Component({
  selector: 'app-modal',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="backdrop" (click)="closed.emit()"></div>
      <div class="dialog" [class]="'size-' + size()" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <header>
          <h2>
            @if (icon()) {
              <span class="card-icon"><fa-icon [icon]="icon()!" /></span>
            }
            {{ title() }}
          </h2>
          <button type="button" class="btn btn-ghost btn-icon" (click)="closed.emit()" aria-label="Fermer">
            <fa-icon icon="xmark" />
          </button>
        </header>
        <div class="body"><ng-content /></div>
        <footer><ng-content select="[modal-footer]" /></footer>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed; inset: 0; background: rgba(13, 35, 70, 0.45); z-index: 1000;
      animation: fade 120ms ease;
    }
    .dialog {
      position: fixed; z-index: 1001; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: calc(100% - 2rem); max-height: calc(100vh - 2rem); display: flex; flex-direction: column;
      background: var(--sc-surface); border-radius: var(--sc-radius-lg); box-shadow: var(--sc-shadow-lg);
      animation: pop 140ms ease;
    }
    .size-sm { max-width: 420px; }
    .size-md { max-width: 600px; }
    .size-lg { max-width: 860px; }
    header {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 1rem 1.25rem; border-bottom: 1px solid var(--sc-border);
    }
    h2 { margin: 0; font-size: 1.1rem; display: flex; align-items: center; gap: 0.6rem; }
    .body { padding: 1.25rem; overflow-y: auto; }
    footer {
      display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.85rem 1.25rem;
      border-top: 1px solid var(--sc-border); background: var(--sc-primary-tint-2);
      border-radius: 0 0 var(--sc-radius-lg) var(--sc-radius-lg);
    }
    footer:empty { display: none; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translate(-50%, -48%); } }
  `,
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input('');
  readonly icon = input<IconProp>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.closed.emit();
  }
}
