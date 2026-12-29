import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardResponse, Role } from '../../core/models';
import { SHARED_UI, StatTone } from '../../shared';
import { DashboardService } from './dashboard.service';

interface QuickLink {
  label: string;
  icon: IconProp;
  route: string;
}

const QUICK_LINKS: Record<Role, QuickLink[]> = {
  ETUDIANT: [
    { label: 'Mes notes', icon: 'graduation-cap', route: '/app/mes-notes' },
    { label: 'Emploi du temps', icon: 'calendar-week', route: '/app/emploi-du-temps' },
    { label: 'Situation financière', icon: 'wallet', route: '/app/ma-situation-financiere' },
    { label: 'Demander un document', icon: 'file-lines', route: '/app/mes-documents' },
  ],
  ENSEIGNANT: [
    { label: 'Mes matières', icon: 'chalkboard-user', route: '/app/matieres' },
    { label: "Faire l'appel", icon: 'clipboard-user', route: '/app/appel' },
    { label: 'Publier une annonce', icon: 'bullhorn', route: '/app/annonces' },
    { label: 'Réclamations', icon: 'comments', route: '/app/reclamations' },
  ],
  SCOLARITE: [
    { label: 'Inscriptions en attente', icon: 'user-check', route: '/app/inscriptions' },
    { label: 'Emploi du temps', icon: 'calendar-week', route: '/app/emploi-du-temps' },
    { label: 'Enregistrer un paiement', icon: 'money-bill-wave', route: '/app/paiements' },
    { label: 'Structure académique', icon: 'sitemap', route: '/app/structure' },
  ],
  ADMIN: [
    { label: 'Utilisateurs', icon: 'users', route: '/app/utilisateurs' },
    { label: 'Structure académique', icon: 'sitemap', route: '/app/structure' },
    { label: 'Inscriptions', icon: 'user-check', route: '/app/inscriptions' },
    { label: 'Annonces', icon: 'bullhorn', route: '/app/annonces' },
  ],
};

@Component({
  selector: 'app-dashboard-page',
  imports: [...SHARED_UI, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(DashboardService);

  protected readonly data = signal<DashboardResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  });
  protected readonly firstName = computed(() => this.auth.me()?.firstName ?? this.auth.displayName().split(' ')[0]);
  protected readonly quickLinks = computed(() => QUICK_LINKS[this.auth.role() ?? 'ETUDIANT']);
  protected readonly today = new Date();

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.get().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected toneOf(key: string): StatTone {
    if (/absence|pending|attente|overdue|retard/i.test(key)) return 'warning';
    if (/balance|solde|due|reject/i.test(key)) return 'danger';
    if (/average|moyenne|credit|validated|paid/i.test(key)) return 'success';
    return 'primary';
  }
}
