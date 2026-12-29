import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LabelKind, labelOf, toneOf } from '../labels';

/** Pastille de statut colorée : <app-status-badge kind="enrollmentStatus" [value]="e.status" />. */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="tone()">{{ label() }}</span>`,
})
export class StatusBadgeComponent {
  readonly kind = input.required<LabelKind>();
  readonly value = input<string | null | undefined>();

  protected readonly label = computed(() => labelOf(this.kind(), this.value()));
  protected readonly tone = computed(() => toneOf(this.kind(), this.value()));
}
