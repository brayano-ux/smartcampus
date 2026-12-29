import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, FaIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="wrap">
      <section class="card error-page">
        <span class="icon"><fa-icon [icon]="['far', 'compass']" /></span>
        <p class="code">404</p>
        <h1>Page introuvable</h1>
        <p class="text-muted">La page que vous cherchez n'existe pas ou a été déplacée.</p>
        <div class="row center">
          <a routerLink="/" class="btn btn-secondary"><fa-icon icon="house" /> Accueil</a>
          @if (auth.authenticated()) {
            <a routerLink="/app" class="btn btn-primary"><fa-icon icon="gauge" /> Mon espace</a>
          }
        </div>
      </section>
    </main>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 1rem; background: linear-gradient(180deg, var(--sc-primary-tint), var(--sc-bg)); }
    .error-page { max-width: 520px; text-align: center; padding: 3rem 2rem; }
    .icon { display: inline-grid; place-items: center; width: 4.5rem; height: 4.5rem; border-radius: 50%; background: var(--sc-primary-tint); color: var(--sc-primary-strong); font-size: 1.8rem; }
    .code { margin: 1rem 0 0; font-size: 3.5rem; font-weight: 800; color: var(--sc-primary-strong); line-height: 1; }
    .center { justify-content: center; }
  `,
})
export class NotFoundPage {
  protected readonly auth = inject(AuthService);
}
