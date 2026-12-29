import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { EmptyStateComponent } from './components/empty-state.component';
import { FieldErrorComponent } from './components/field-error.component';
import { LoadingComponent } from './components/loading.component';
import { ModalComponent } from './components/modal.component';
import { PageHeaderComponent } from './components/page-header.component';
import { PaginationComponent } from './components/pagination.component';
import { StatCardComponent } from './components/stat-card.component';
import { StatusBadgeComponent } from './components/status-badge.component';
import { DayOfWeekPipe, GradePipe, HourMinutePipe, LabelPipe, MoneyPipe } from './pipes';

export * from './components/empty-state.component';
export * from './components/field-error.component';
export * from './components/loading.component';
export * from './components/modal.component';
export * from './components/page-header.component';
export * from './components/pagination.component';
export * from './components/stat-card.component';
export * from './components/status-badge.component';
export * from './services/confirm.service';
export * from './labels';
export * from './pipes';
export * from './validators';

/** Briques d'interface réutilisées par la plupart des écrans. */
export const SHARED_UI = [
  FaIconComponent,
  PageHeaderComponent,
  StatCardComponent,
  EmptyStateComponent,
  LoadingComponent,
  ModalComponent,
  PaginationComponent,
  StatusBadgeComponent,
  FieldErrorComponent,
  LabelPipe,
  DayOfWeekPipe,
  MoneyPipe,
  GradePipe,
  HourMinutePipe,
] as const;
