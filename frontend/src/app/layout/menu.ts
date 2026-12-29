import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { Role } from '../core/models';

export interface MenuItem {
  label: string;
  icon: IconProp;
  route: string;
  /** Rôles autorisés ; absent = tous les utilisateurs connectés. */
  roles?: Role[];
  exact?: boolean;
}

export interface MenuSection {
  title: string;
  items: MenuItem[];
}

const STAFF: Role[] = ['ADMIN', 'SCOLARITE'];

/** Menu latéral : chaque entrée est filtrée selon les rôles de l'utilisateur. */
export const MENU: MenuSection[] = [
  {
    title: 'Général',
    items: [
      { label: 'Tableau de bord', icon: 'gauge', route: '/app', exact: true },
      { label: 'Emploi du temps', icon: 'calendar-week', route: '/app/emploi-du-temps' },
      { label: 'Annonces', icon: 'bullhorn', route: '/app/annonces' },
      { label: 'Notifications', icon: 'bell', route: '/app/notifications' },
    ],
  },
  {
    title: 'Ma scolarité',
    items: [
      { label: 'Mes notes', icon: 'graduation-cap', route: '/app/mes-notes', roles: ['ETUDIANT'] },
      { label: 'Mes absences', icon: 'user-clock', route: '/app/mes-absences', roles: ['ETUDIANT'] },
      { label: 'Situation financière', icon: 'wallet', route: '/app/ma-situation-financiere', roles: ['ETUDIANT'] },
      { label: 'Mes inscriptions', icon: 'id-card', route: '/app/mes-inscriptions', roles: ['ETUDIANT'] },
      { label: 'Mes réclamations', icon: 'comment-dots', route: '/app/mes-reclamations', roles: ['ETUDIANT'] },
      { label: 'Mes documents', icon: 'file-lines', route: '/app/mes-documents', roles: ['ETUDIANT'] },
    ],
  },
  {
    title: 'Enseignement',
    items: [
      { label: 'Mes matières', icon: 'chalkboard-user', route: '/app/matieres', roles: ['ENSEIGNANT'] },
      { label: 'Évaluations & notes', icon: 'clipboard-list', route: '/app/matieres', roles: STAFF },
      { label: "Faire l'appel", icon: 'clipboard-user', route: '/app/appel', roles: ['ENSEIGNANT', 'SCOLARITE'] },
      { label: 'Réclamations', icon: 'comments', route: '/app/reclamations', roles: ['ENSEIGNANT', ...STAFF] },
    ],
  },
  {
    title: 'Scolarité',
    items: [
      { label: 'Inscriptions', icon: 'user-check', route: '/app/inscriptions', roles: STAFF },
      { label: 'Étudiants', icon: 'user-graduate', route: '/app/etudiants', roles: [...STAFF, 'ENSEIGNANT'] },
      { label: 'Absences', icon: 'user-clock', route: '/app/absences', roles: STAFF },
      { label: 'Paiements', icon: 'money-bill-wave', route: '/app/paiements', roles: STAFF },
      { label: 'Demandes de documents', icon: 'file-signature', route: '/app/demandes-documents', roles: STAFF },
      { label: 'Structure académique', icon: 'sitemap', route: '/app/structure', roles: STAFF },
    ],
  },
  {
    title: 'Vie du campus',
    items: [
      { label: 'Événements', icon: 'calendar-check', route: '/app/evenements' },
      { label: 'Clubs', icon: 'people-group', route: '/app/clubs' },
      { label: 'Bibliothèque', icon: 'book-open', route: '/app/bibliotheque' },
    ],
  },
  {
    title: 'Administration',
    items: [{ label: 'Utilisateurs', icon: 'users', route: '/app/utilisateurs', roles: ['ADMIN'] }],
  },
];
