import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { NotificationResponse, PageResponse } from '../../core/models';
import { NotificationsService } from '../../core/services/notifications.service';
import { SHARED_UI } from '../../shared';

const TYPE_ICONS: Record<string, IconProp> = {
  INFO: 'circle-info',
  GRADE: 'graduation-cap',
  ENROLLMENT: 'user-check',
  ABSENCE: 'user-clock',
  PAYMENT: 'coins',
  CLAIM: 'comments',
  DOCUMENT: 'file-lines',
  EVENT: 'calendar-check',
};

/**
 * Le backend stocke un lien court (ex. « /grades ») : on le traduit vers les routes Angular.
 * Un lien commençant déjà par /app est utilisé tel quel.
 */
const LINK_ALIASES: Record<string, string> = {
  '/grades': '/app/mes-notes',
  '/transcript': '/app/mes-notes',
  '/enrollments': '/app/mes-inscriptions',
  '/absences': '/app/mes-absences',
  '/finance': '/app/ma-situation-financiere',
  '/payments': '/app/ma-situation-financiere',
  '/claims': '/app/mes-reclamations',
  '/documents': '/app/mes-documents',
  '/document-requests': '/app/mes-documents',
  '/events': '/app/evenements',
  '/announcements': '/app/annonces',
  '/schedule': '/app/emploi-du-temps',
};

function resolveLink(link: string | null): string {
  if (!link) return '/app';
  if (link.startsWith('/app')) return link;
  const path = link.startsWith('/') ? link : `/${link}`;
  return LINK_ALIASES[path] ?? `/app${path}`;
}

@Component({
  selector: 'app-notifications-page',
  imports: [...SHARED_UI, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Notifications" [subtitle]="notifications.unread() + ' notification(s) non lue(s)'" icon="bell">
      <button type="button" class="btn btn-secondary" [disabled]="!notifications.unread()" (click)="markAll()">
        <fa-icon icon="check-double" /> Tout marquer comme lu
      </button>
    </app-page-header>

    <section class="card flush">
      @if (loading()) {
        <app-loading />
      } @else if (!page()?.content?.length) {
        <app-empty-state [icon]="['far', 'bell']" title="Aucune notification" message="Vous êtes à jour !" />
      } @else {
        <ul class="notifs">
          @for (n of page()!.content; track n.id) {
            <li [class.unread]="!n.read">
              <span class="icon"><fa-icon [icon]="iconOf(n.type)" /></span>
              <div class="body">
                <p class="fw-600">{{ n.title }}</p>
                <p class="text-sm text-muted">{{ n.message }}</p>
                <p class="text-xs text-muted">{{ n.type | label: 'notificationType' }} · {{ n.createdAt | date: 'd MMM y à HH:mm' }}</p>
              </div>
              <div class="actions">
                @if (n.link) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="openLink(n)"><fa-icon icon="arrow-right" /> Voir</button>
                }
                @if (!n.read) {
                  <button type="button" class="btn btn-ghost btn-sm" (click)="markRead(n)"><fa-icon icon="check" /> Lu</button>
                }
              </div>
            </li>
          }
        </ul>
        <app-pagination [page]="page()" (pageChange)="load($event)" />
      }
    </section>
  `,
  styles: `
    .notifs { list-style: none; margin: 0; padding: 0; }
    .notifs li { display: flex; gap: 1rem; align-items: flex-start; padding: 1rem 1.25rem; border-bottom: 1px solid var(--sc-border); }
    .notifs li.unread { background: var(--sc-primary-tint-2); }
    .notifs li.unread .icon { background: var(--sc-primary); color: var(--sc-on-primary); }
    .icon { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--sc-primary-tint); color: var(--sc-primary-strong); flex-shrink: 0; }
    .body { flex: 1; p { margin: 0 0 0.15rem; } }
    .actions { display: flex; gap: 0.25rem; flex-wrap: wrap; justify-content: flex-end; }
  `,
})
export class NotificationsPage implements OnInit {
  protected readonly notifications = inject(NotificationsService);
  private readonly router = inject(Router);

  protected readonly page = signal<PageResponse<NotificationResponse> | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.load();
  }

  protected load(page = 0): void {
    this.loading.set(true);
    this.notifications.list(page).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.notifications.refreshUnread();
  }

  protected iconOf(type: string): IconProp {
    return TYPE_ICONS[type] ?? 'bell';
  }

  protected markRead(n: NotificationResponse): void {
    this.notifications.markRead(n.id).subscribe(() => this.setRead(n.id));
  }

  protected markAll(): void {
    this.notifications.markAllRead().subscribe(() =>
      this.page.update((p) => (p ? { ...p, content: p.content.map((n) => ({ ...n, read: true })) } : p)),
    );
  }

  protected openLink(n: NotificationResponse): void {
    if (!n.read) this.notifications.markRead(n.id).subscribe();
    void this.router.navigateByUrl(resolveLink(n.link));
  }

  private setRead(id: number): void {
    this.page.update((p) => (p ? { ...p, content: p.content.map((n) => (n.id === id ? { ...n, read: true } : n)) } : p));
  }
}
