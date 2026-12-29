import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { PageResponse } from '../../core/models';

/** Pagination pour une PageResponse (pages indexées à partir de 0). */
@Component({
  selector: 'app-pagination',
  imports: [FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = page();
    @if (p && p.totalElements > 0) {
      <nav class="pagination" aria-label="Pagination">
        <span class="text-muted text-sm">
          {{ from() }}–{{ to() }} sur {{ p.totalElements }}
        </span>
        <div class="row">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="p.page <= 0"
            (click)="pageChange.emit(p.page - 1)"
            aria-label="Page précédente"
          >
            <fa-icon icon="chevron-left" />
          </button>
          <span class="text-sm fw-600">Page {{ p.page + 1 }} / {{ p.totalPages || 1 }}</span>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            [disabled]="p.page + 1 >= p.totalPages"
            (click)="pageChange.emit(p.page + 1)"
            aria-label="Page suivante"
          >
            <fa-icon icon="chevron-right" />
          </button>
        </div>
      </nav>
    }
  `,
  styles: `
    .pagination {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
      padding: 0.75rem 1rem; border-top: 1px solid var(--sc-border);
    }
  `,
})
export class PaginationComponent {
  readonly page = input<PageResponse<unknown> | null>(null);
  readonly pageChange = output<number>();

  protected readonly from = computed(() => {
    const p = this.page();
    return p ? p.page * p.size + 1 : 0;
  });
  protected readonly to = computed(() => {
    const p = this.page();
    return p ? Math.min((p.page + 1) * p.size, p.totalElements) : 0;
  });
}
