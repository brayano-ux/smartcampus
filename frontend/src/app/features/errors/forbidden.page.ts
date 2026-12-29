import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

@Component({
  selector: 'app-forbidden-page',
  imports: [RouterLink, FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card error-page">
      <span class="icon"><fa-icon icon="lock" /></span>
      <p class="code">403</p>
      <h1>Accès refusé</h1>
      <p class="text-muted">Vous n'avez pas les droits nécessaires pour accéder à cette page. Si vous pensez qu'il s'agit d'une erreur, contactez l'administrateur ou le service de la scolarité.</p>
      <a routerLink="/app" class="btn btn-primary"><fa-icon icon="gauge" /> Retour au tableau de bord</a>
    </section>
  `,
  styles: `
    .error-page { max-width: 560px; margin: 3rem auto; text-align: center; padding: 3rem 2rem; }
    .icon { display: inline-grid; place-items: center; width: 4.5rem; height: 4.5rem; border-radius: 50%; background: var(--sc-danger-tint); color: var(--sc-danger); font-size: 1.8rem; }
    .code { margin: 1rem 0 0; font-size: 3rem; font-weight: 800; color: var(--sc-primary-strong); line-height: 1; }
    p { max-width: 440px; margin-left: auto; margin-right: auto; }
  `,
})
export class ForbiddenPage {}
