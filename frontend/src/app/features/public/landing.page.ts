import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { AuthService } from '../../core/auth/auth.service';

interface Feature {
  icon: IconProp;
  title: string;
  text: string;
}

@Component({
  selector: 'app-landing-page',
  imports: [RouterLink, FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.page.html',
  styleUrl: './landing.page.scss',
})
export class LandingPage {
  protected readonly auth = inject(AuthService);
  protected readonly year = new Date().getFullYear();

  protected readonly features: Feature[] = [
    { icon: 'user-check', title: 'Inscriptions en ligne', text: 'Pré-inscription depuis chez vous, validation par la scolarité et attribution du matricule.' },
    { icon: 'calendar-week', title: 'Emploi du temps', text: 'Votre semaine de cours, salles et enseignants, sans conflit de créneaux.' },
    { icon: 'graduation-cap', title: 'Notes & relevés', text: 'Moyennes par matière, moyenne générale pondérée et crédits validés en temps réel.' },
    { icon: 'user-clock', title: 'Assiduité', text: "Appel numérique par séance et suivi des absences et des justificatifs." },
    { icon: 'bullhorn', title: 'Annonces & notifications', text: 'Les informations importantes du campus arrivent directement à vous.' },
    { icon: 'wallet', title: 'Frais de scolarité', text: 'Montants dus, paiements enregistrés et solde toujours à jour.' },
    { icon: 'people-group', title: 'Vie associative', text: 'Clubs, événements du campus et inscriptions en un clic.' },
    { icon: 'book-open', title: 'Bibliothèque', text: 'Catalogue en ligne, emprunts et dates de retour.' },
  ];

  protected readonly roles: Feature[] = [
    { icon: 'user-graduate', title: 'Étudiants', text: 'Consultez vos notes, votre planning, vos absences et faites vos demandes.' },
    { icon: 'chalkboard-user', title: 'Enseignants', text: "Saisissez vos notes, faites l'appel et publiez vos annonces de cours." },
    { icon: 'building-columns', title: 'Scolarité', text: 'Gérez inscriptions, structure académique, plannings, paiements et documents.' },
    { icon: 'user-shield', title: 'Administration', text: 'Pilotez les comptes, les rôles et la sécurité de la plateforme.' },
  ];

  protected login(): void {
    void this.auth.login('/app');
  }
}
