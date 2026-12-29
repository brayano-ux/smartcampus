import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guards';

const STAFF = ['ADMIN', 'SCOLARITE'] as const;

export const routes: Routes = [
  // ------------------------------------------------------------------ Public
  {
    path: '',
    pathMatch: 'full',
    title: 'SmartCampus — Gestion de la vie universitaire',
    loadComponent: () => import('./features/public/landing.page').then((m) => m.LandingPage),
  },
  {
    path: 'inscription',
    title: 'Pré-inscription — SmartCampus',
    loadComponent: () => import('./features/public/register.page').then((m) => m.RegisterPage),
  },

  // ------------------------------------------------------------------ Espace connecté
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        title: 'Tableau de bord — SmartCampus',
        loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'profil',
        title: 'Mon profil — SmartCampus',
        loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: 'emploi-du-temps',
        title: 'Emploi du temps — SmartCampus',
        loadComponent: () => import('./features/schedule/schedule.page').then((m) => m.SchedulePage),
      },

      // Étudiant
      {
        path: 'mes-notes',
        title: 'Mes notes — SmartCampus',
        canActivate: [roleGuard('ETUDIANT')],
        loadComponent: () => import('./features/grades/my-transcript.page').then((m) => m.MyTranscriptPage),
      },
      {
        path: 'mes-absences',
        title: 'Mes absences — SmartCampus',
        canActivate: [roleGuard('ETUDIANT')],
        loadComponent: () => import('./features/absences/my-absences.page').then((m) => m.MyAbsencesPage),
      },
      {
        path: 'ma-situation-financiere',
        title: 'Situation financière — SmartCampus',
        canActivate: [roleGuard('ETUDIANT')],
        loadComponent: () => import('./features/finance/my-finance.page').then((m) => m.MyFinancePage),
      },
      {
        path: 'mes-inscriptions',
        title: 'Mes inscriptions — SmartCampus',
        canActivate: [roleGuard('ETUDIANT')],
        loadComponent: () => import('./features/enrollments/my-enrollments.page').then((m) => m.MyEnrollmentsPage),
      },
      {
        path: 'mes-reclamations',
        title: 'Mes réclamations — SmartCampus',
        canActivate: [roleGuard('ETUDIANT')],
        loadComponent: () => import('./features/claims/my-claims.page').then((m) => m.MyClaimsPage),
      },
      {
        path: 'mes-documents',
        title: 'Mes demandes de documents — SmartCampus',
        canActivate: [roleGuard('ETUDIANT')],
        loadComponent: () => import('./features/documents/my-documents.page').then((m) => m.MyDocumentsPage),
      },

      // Enseignement
      {
        path: 'matieres',
        title: 'Matières — SmartCampus',
        canActivate: [roleGuard('ENSEIGNANT', ...STAFF)],
        loadComponent: () => import('./features/grades/courses.page').then((m) => m.CoursesPage),
      },
      {
        path: 'matieres/:courseId',
        title: 'Évaluations — SmartCampus',
        canActivate: [roleGuard('ENSEIGNANT', ...STAFF)],
        loadComponent: () => import('./features/grades/evaluations.page').then((m) => m.EvaluationsPage),
      },
      {
        path: 'matieres/:courseId/evaluations/:evaluationId',
        title: 'Saisie des notes — SmartCampus',
        canActivate: [roleGuard('ENSEIGNANT', ...STAFF)],
        loadComponent: () => import('./features/grades/grade-sheet.page').then((m) => m.GradeSheetPage),
      },
      {
        path: 'appel',
        title: "Faire l'appel — SmartCampus",
        canActivate: [roleGuard('ENSEIGNANT', 'SCOLARITE')],
        loadComponent: () => import('./features/absences/roll-call.page').then((m) => m.RollCallPage),
      },
      {
        path: 'reclamations',
        title: 'Réclamations — SmartCampus',
        canActivate: [roleGuard('ENSEIGNANT', ...STAFF)],
        loadComponent: () => import('./features/claims/claims.page').then((m) => m.ClaimsPage),
      },

      // Scolarité
      {
        path: 'inscriptions',
        title: 'Inscriptions — SmartCampus',
        canActivate: [roleGuard(...STAFF)],
        loadComponent: () => import('./features/enrollments/enrollments.page').then((m) => m.EnrollmentsPage),
      },
      {
        path: 'etudiants',
        title: 'Étudiants — SmartCampus',
        canActivate: [roleGuard('ENSEIGNANT', ...STAFF)],
        loadComponent: () => import('./features/students/students.page').then((m) => m.StudentsPage),
      },
      {
        path: 'etudiants/:id',
        title: 'Fiche étudiant — SmartCampus',
        canActivate: [roleGuard('ENSEIGNANT', ...STAFF)],
        loadComponent: () => import('./features/students/student-detail.page').then((m) => m.StudentDetailPage),
      },
      {
        path: 'absences',
        title: 'Absences — SmartCampus',
        canActivate: [roleGuard(...STAFF)],
        loadComponent: () => import('./features/absences/absences.page').then((m) => m.AbsencesPage),
      },
      {
        path: 'paiements',
        title: 'Paiements — SmartCampus',
        canActivate: [roleGuard(...STAFF)],
        loadComponent: () => import('./features/finance/payments.page').then((m) => m.PaymentsPage),
      },
      {
        path: 'demandes-documents',
        title: 'Demandes de documents — SmartCampus',
        canActivate: [roleGuard(...STAFF)],
        loadComponent: () => import('./features/documents/document-requests.page').then((m) => m.DocumentRequestsPage),
      },
      {
        path: 'structure',
        title: 'Structure académique — SmartCampus',
        canActivate: [roleGuard(...STAFF)],
        loadComponent: () => import('./features/structure/structure.page').then((m) => m.StructurePage),
      },

      // Administration
      {
        path: 'utilisateurs',
        title: 'Utilisateurs — SmartCampus',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () => import('./features/users/users.page').then((m) => m.UsersPage),
      },

      // Tous
      {
        path: 'annonces',
        title: 'Annonces — SmartCampus',
        loadComponent: () => import('./features/announcements/announcements.page').then((m) => m.AnnouncementsPage),
      },
      {
        path: 'notifications',
        title: 'Notifications — SmartCampus',
        loadComponent: () => import('./features/notifications/notifications.page').then((m) => m.NotificationsPage),
      },
      {
        path: 'evenements',
        title: 'Événements — SmartCampus',
        loadComponent: () => import('./features/events/events.page').then((m) => m.EventsPage),
      },
      {
        path: 'clubs',
        title: 'Clubs — SmartCampus',
        loadComponent: () => import('./features/clubs/clubs.page').then((m) => m.ClubsPage),
      },
      {
        path: 'bibliotheque',
        title: 'Bibliothèque — SmartCampus',
        loadComponent: () => import('./features/library/library.page').then((m) => m.LibraryPage),
      },
      {
        path: 'acces-refuse',
        title: 'Accès refusé — SmartCampus',
        loadComponent: () => import('./features/errors/forbidden.page').then((m) => m.ForbiddenPage),
      },
    ],
  },

  {
    path: '**',
    title: 'Page introuvable — SmartCampus',
    loadComponent: () => import('./features/errors/not-found.page').then((m) => m.NotFoundPage),
  },
];
