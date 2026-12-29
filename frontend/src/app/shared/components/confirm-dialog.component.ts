import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { ConfirmService } from '../services/confirm.service';
import { ModalComponent } from './modal.component';

@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalComponent, FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = confirm.pending();
    <app-modal
      [open]="!!p"
      [title]="p?.title ?? ''"
      [icon]="p?.danger ? 'triangle-exclamation' : 'circle-question'"
      size="sm"
      (closed)="confirm.close(false)"
    >
      <p>{{ p?.message }}</p>
      <ng-container modal-footer>
        <button type="button" class="btn btn-secondary" (click)="confirm.close(false)">
          {{ p?.cancelLabel ?? 'Annuler' }}
        </button>
        <button
          type="button"
          class="btn"
          [class.btn-danger-solid]="p?.danger"
          [class.btn-primary]="!p?.danger"
          (click)="confirm.close(true)"
        >
          <fa-icon [icon]="p?.danger ? 'trash' : 'check'" />
          {{ p?.confirmLabel ?? 'Confirmer' }}
        </button>
      </ng-container>
    </app-modal>
  `,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
}
