import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { ToastKind, ToastService } from '../../core/services/toast.service';

const ICONS: Record<ToastKind, IconProp> = {
  success: 'circle-check',
  error: 'circle-xmark',
  warning: 'triangle-exclamation',
  info: 'circle-info',
};

@Component({
  selector: 'app-toast-container',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.kind" role="alert">
          <fa-icon [icon]="icons[t.kind]" class="kind-icon" />
          <div class="content">
            <strong>{{ t.title }}</strong>
            @if (t.message) {
              <span>{{ t.message }}</span>
            }
          </div>
          <button type="button" class="close" (click)="toast.dismiss(t.id)" aria-label="Fermer la notification">
            <fa-icon icon="xmark" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed; top: 1rem; right: 1rem; z-index: 2000; display: flex; flex-direction: column; gap: 0.5rem;
      width: min(380px, calc(100vw - 2rem));
    }
    .toast {
      display: flex; gap: 0.75rem; align-items: flex-start; padding: 0.85rem 1rem; background: var(--sc-surface);
      border: 1px solid var(--sc-border); border-left: 4px solid var(--sc-primary); border-radius: var(--sc-radius);
      box-shadow: var(--sc-shadow); animation: slide 160ms ease;
    }
    .toast.success { border-left-color: var(--sc-success); .kind-icon { color: var(--sc-success); } }
    .toast.error { border-left-color: var(--sc-danger); .kind-icon { color: var(--sc-danger); } }
    .toast.warning { border-left-color: var(--sc-warning); .kind-icon { color: var(--sc-warning); } }
    .toast.info .kind-icon { color: var(--sc-primary-strong); }
    .kind-icon { font-size: 1.1rem; margin-top: 1px; }
    .content { flex: 1; display: flex; flex-direction: column; gap: 0.15rem; font-size: var(--sc-fs-sm); }
    .content span { color: var(--sc-ink-soft); }
    .close { background: none; border: none; color: var(--sc-muted); cursor: pointer; padding: 0.1rem; }
    @keyframes slide { from { opacity: 0; transform: translateX(12px); } }
  `,
})
export class ToastContainerComponent {
  protected readonly toast = inject(ToastService);
  protected readonly icons = ICONS;
}
